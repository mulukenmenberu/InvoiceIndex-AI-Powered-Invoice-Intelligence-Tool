# InvoiceIndex Architecture

## System Overview

InvoiceIndex is a serverless, AI-powered invoice intelligence application built for small and medium workplaces that need to store, extract, search, review, export, and manage invoices.

The current implementation uses AWS Amplify for frontend hosting and infrastructure delivery, AWS Lambda for application handlers, Amazon API Gateway for HTTP access, Amazon S3 for private document storage, Amazon DynamoDB for user and invoice records, Amazon Bedrock for document extraction, AWS KMS for encryption, and AWS Secrets Manager for the custom JWT signing secret.

## Infrastructure Delivery

The web app is hosted on **AWS Amplify Gen 3**, configured by [`frontend/amplify.jsonc`](../../frontend/amplify.jsonc). Backend infrastructure is defined with AWS CDK in [`amplify/backend.ts`](../../amplify/backend.ts) and deployed by the Amplify backend pipeline. It stays a CDK stack because Gen 3's built-in backend is managed Postgres with no Lambda, API Gateway or DynamoDB.

The backend stack provisions:

- Amazon API Gateway REST API
- Six AWS Lambda functions
- A private KMS-encrypted S3 invoice bucket
- DynamoDB user, invoice, and daily quota records
- AWS Secrets Manager JWT secret
- A KMS customer-managed encryption key
- S3 ObjectCreated processing notifications
- IAM grants for DynamoDB, S3, KMS, Secrets Manager, and Bedrock

The backend build specification is [`amplify.yml`](../../amplify.yml). It prepares Linux-compatible Lambda dependencies, copies application source code into the Lambda asset directory, and runs the backend pipeline deployment. The web app is built and served by Amplify Gen 3 (`aws amplifygen3 deploy`), which reads the API URL from the `VITE_API_BASE_URL` build variable.

## Client Layer

- React, TypeScript, and Vite frontend
- Responsive dashboard and landing experience
- AWS Amplify Hosting deployment
- Separate public use-cases article route
- Custom Lambda JWT authentication
- Live and local demo modes
- Bulk file selection and background upload queue
- Browser notifications for upload and extraction completion
- CSV and PDF export preview with selectable columns
- Dynamic dashboard, invoice, tax, search, settings, and use-cases views

## API Gateway Routes

| Route | Method | Handler | Purpose |
|---|---|---|---|
| `/auth/register` | POST | Auth | Register a user and issue a JWT |
| `/auth/login` | POST | Auth | Authenticate and issue a JWT |
| `/auth/me` | GET | Auth | Retrieve the authenticated profile |
| `/auth/password` | PUT | Auth | Change an authenticated user's password |
| `/invoices/upload` | POST | Upload | Reserve quota and generate a presigned S3 PUT URL |
| `/invoices/upload/cancel` | POST | Upload | Cancel an initiated upload and release quota |
| `/invoices/quota` | GET | Upload | Return the UTC-daily upload quota |
| `/invoices/search` | GET | Search | Search invoice metadata and extracted fields |
| `/invoices` | GET | Search | List accessible invoice records |
| `/invoices/{invoiceId}` | GET | Get | Retrieve invoice details and a presigned preview URL |
| `/invoices/{invoiceId}` | DELETE | Delete | Remove an invoice record and source document |

## Authentication

InvoiceIndex uses custom JWT authentication backed by DynamoDB.

- Passwords are PBKDF2-SHA256 hashed with random salts.
- The JWT signing secret is stored in AWS Secrets Manager.
- Lambda reads the bearer token and resolves the authenticated user ID.
- Password changes verify the current password before replacing the stored hash.
- The browser stores the access token locally and sends it as `Authorization: Bearer <token>`.

## Daily Upload Quota

The platform permits three successful uploads per authenticated user per UTC day.

The quota workflow is atomic:

1. Before generating a presigned URL, Lambda reserves one slot in DynamoDB.
2. DynamoDB rejects the reservation if the user already has three reserved successes.
3. A successful S3 upload and processing reservation keeps the slot consumed.
4. Presigned URL generation failure releases the reservation.
5. DynamoDB save failure releases the reservation.
6. Cancelled upload releases the reservation.
7. Bedrock or document-processing failure releases the reservation.

The frontend shows `used / limit` in the upload modal and sidebar. A fourth upload or a selection larger than the remaining allowance is disabled and explained before upload begins.

## Invoice Upload Flow

1. The browser validates file format and a 1 MB file-size limit.
2. The browser can select or drag multiple invoices.
3. The upload modal validates the remaining daily quota.
4. Each file calls `POST /invoices/upload`.
5. Upload Lambda reserves quota and creates an initial DynamoDB invoice record.
6. Upload Lambda returns a presigned S3 PUT URL and invoice ID.
7. The browser uploads the document directly to the private S3 bucket.
8. The browser closes the modal and places processing in a background upload queue.
9. The queue polls invoice status while the user continues working.
10. Processing success or failure produces an in-app and browser notification.

## Background Processing

Bulk upload jobs are managed in the browser with persistent local job state. Single uploads use the same queue behavior.

Processing jobs poll invoice status every few seconds until they reach `PROCESSED` or `FAILED`. Browser notifications are requested only as a user-facing enhancement; the in-app notification drawer remains available if browser notifications are unavailable or denied.

The AWS source of truth remains DynamoDB and S3, while browser queue state is only a client progress tracker.

## AI Extraction

The process Lambda is triggered by `S3:ObjectCreated:*` for keys beginning with `raw/`.

The Bedrock service:

- Uses the Amazon Bedrock Converse API
- Supports configured vision-capable Bedrock model IDs
- The current default model is `us.amazon.nova-lite-v1:0`
- Sends PDF or image content with a structured extraction prompt
- Parses vendor, invoice number, dates, currency, totals, tax, confidence, line items, and tax breakdowns
- Preserves arbitrary key-value pairs and extracted tables
- Stores dynamic fields for later search and display
- Marks the invoice as `PROCESSING`, `PROCESSED`, or `FAILED`

## DynamoDB Model

### User Records

A user record stores:

- User ID
- Email
- Password hash
- Full name
- Plan tier
- Creation time

A global secondary index supports email lookup.

### Invoice Records

Invoice records are partitioned by `USER#{userId}` and sorted by `INVOICE#{invoiceId}`.

They store:

- Invoice and file metadata
- Document title
- Vendor and tax information
- Invoice and due dates
- Currency and monetary totals
- Confidence score
- Line items
- Tax breakdowns
- Arbitrary key-value fields
- Extracted tables
- Search tokens
- Processing status
- Quota reservation state
- Creation and update timestamps
- Error details when processing fails

### Daily Quota Records

Quota records use a per-user and UTC-date key and store the reserved successful-upload count.

## Search

Search combines normalized fields and DynamoDB search tokens.

The frontend starts a debounced search after at least three characters, executes on Enter or focus-out, and shows a spinner inside the search field.

Search results show:

- Vendor and invoice number
- Issue and due dates
- Total and tax amounts
- Currency and confidence
- Matching line items
- Dynamic extracted key-value fields
- Raw extraction summary

## Document Preview

The get-invoice handler generates a short-lived S3 presigned download URL for the original document.

The invoice table supports:

- A dedicated details panel button
- Row-click details
- Dynamic additional-information key/value sections
- Extracted table fields
- Original document preview when a presigned URL is available

## Export

The dashboard, invoice register, and taxes view use a shared modern export modal.

It supports:

- CSV download
- PDF download
- Column selection
- Modern preview
- File names derived from the export title
- Dynamic row and column counts

## Security

- S3 has public access blocked and requires TLS
- S3 documents are encrypted with AWS KMS
- DynamoDB tables use customer-managed KMS encryption
- JWT signing material is stored in Secrets Manager
- API methods require valid bearer authentication where required
- Lambda execution roles receive scoped grants
- Presigned URLs are short-lived
- No AWS credentials are committed to the frontend
- Production environment validation rejects insecure JWT defaults

## Reliability and Failure Handling

- Upload quota is reserved atomically
- Failed presigned URL generation releases quota
- Failed DynamoDB persistence releases quota
- Cancelled uploads release quota
- Processing failures release quota and persist failure state
- S3 processing is idempotent and skips already-processed documents
- Frontend pollers distinguish processing, success, and failure states
- Transient network failures do not immediately fail a background processing job

## Frontend Application Structure

The dashboard includes:

- Dashboard overview
- Invoice management
- Taxes and VAT
- Content-based search
- Bulk upload
- Use cases article route
- Workspace settings
- Password change
- Export previews
- Notifications

The public use-cases route is `/invoiceindex-invoice-intelligency-tool-use-cases` and has canonical metadata and structured article data for SEO and AI crawlers.

## Operational Considerations

- Amazon Bedrock model access must be enabled in the selected region.
- The Bedrock model ID and region are environment variables.
- AWS costs are primarily determined by Bedrock extraction, S3 storage, and API/Lambda traffic.
- DynamoDB, Lambda, and API Gateway scale without persistent idle application servers.
- Public deployment requires Amplify Hosting SPA rewrite rules for client-side routes.
