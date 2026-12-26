<div align="center">

# InvoiceIndex

### AI-Powered Invoice Intelligence & Content-Based Search Platform

Serverless AI invoice processing on AWS: upload invoices, extract structured line items with Amazon Bedrock, and search instantly across every word and tax breakdown.

[![License: Apache 2.0](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](LICENSE)
[![React](https://img.shields.io/badge/Frontend-React%2018%20%2B%20TypeScript-61dafb.svg)](frontend/)
[![AWS](https://img.shields.io/badge/Cloud-AWS%20Amplify-ff9900.svg)](amplify/)
[![AI](https://img.shields.io/badge/AI-Amazon%20Bedrock%20Claude%20Vision-8b5cf6.svg)](docs/architecture/ARCHITECTURE.md)

</div>

> **AWS Amplify Hackathon Submission** — InvoiceIndex is built for the **Amplify Your Ideas** builder competition. Submission category tag: **`#workplace-efficiency`**.

---

## AWS Agent Toolkit

InvoiceIndex was built with **Kiro as the agentic development tool**, supported by **AWS Agent Toolkit** and the **AWS Amplify skill**. The skill helped guide the Amplify backend, AWS infrastructure, Lambda packaging, and deployment configuration.

- [AWS Agent Toolkit and AWS Amplify proof](docs/hackathon/agent-toolkit-proof.md)
- [Installed AWS skills screenshot](docs/hackathon/amplify-skill-installed.png)

---

## Architecture Overview

InvoiceIndex connects a modern React web frontend to an event-driven AWS serverless backend. Uploaded invoices are processed through multi-modal AI models on Amazon Bedrock without complex queuing overhead or third-party auth lock-in.

<div align="center">
  <img src="frontend/public/invoiceindex-architecture-v2.gif" alt="InvoiceIndex Cloud Architecture Diagram" width="100%" />
</div>

### End-to-End Execution Flow

1. **Load the App:** The user browser fetches the single-page application over HTTPS from Amazon CloudFront, backed by an Amazon S3 static web bucket.
2. **Sign In:** API Gateway routes authentication requests to the Auth Lambda, which verifies credentials against Amazon DynamoDB and issues signed JWT tokens (no AWS Cognito dependency).
3. **Upload Invoice:** The Upload Lambda generates an S3 presigned `PUT` URL. The client securely streams the PDF, PNG, or JPG directly into the private S3 raw bucket.
4. **AI Extraction:** An `s3:ObjectCreated` event automatically invokes the Process Invoice Lambda. Amazon Bedrock (Claude Vision) reads the document, deskews images, extracts structured line items, VAT rates, and totals, and writes JSON records into DynamoDB.
5. **Search & Preview:** Users query any term (e.g., *"EC2"*, *"20% VAT"*, *"Dell"*). The Search Lambda scans/queries DynamoDB and returns matched metadata alongside temporary S3 presigned `GET` URLs for high-resolution document viewing.

---

## Key Features

- **Zero-Template Multi-Format Ingestion:** Accepts native vector PDFs, mobile camera snapshots, and scanned paper receipts without predefined OCR templates.
- **Deep Content Search:** Queries go beyond header metadata—search directly inside SKU descriptions, line-item quantities, seller VAT IDs, and payment terms.
- **Secure & Private Storage:** Invoices reside in private S3 buckets with KMS encryption at rest. Documents are rendered via time-limited presigned URLs.
- **Lightweight Serverless Architecture:** Built purely on AWS Lambda, API Gateway, DynamoDB, and Bedrock. No SQS queues, no Cognito complexity, and zero idle container costs.
- **Enterprise-Grade UI:** High-conversion interface featuring real-time OCR previews, interactive sandbox queries, and financial metrics.

---

## Repository Structure

```
InvoiceIndex/
├── frontend/                     # React 18 + Vite + TypeScript + Tailwind CSS
│   ├── public/                   # Static assets & architecture visuals
│   ├── src/
│   │   ├── components/           # Reusable UI & layout components (Navbar, Footer)
│   │   ├── features/
│   │   │   ├── landing/          # Hero, live preview, pricing, use cases
│   │   │   ├── dashboard/        # Overview, metrics, settings
│   │   │   ├── invoices/         # Invoice list table & direct upload modal
│   │   │   └── search/           # Content-based search console
│   │   ├── lib/                  # Environment config & helper utilities
│   │   └── types/                # TypeScript data interfaces
│   ├── package.json
│   └── vite.config.ts
│
├── backend/                      # Python 3.12+ AWS Lambda Services
│   ├── src/
│   │   ├── functions/            # upload_invoice, process_invoice, search, auth
│   │   ├── services/             # S3, DynamoDB, Bedrock integrations
│   │   ├── models/               # Domain data models
│   │   └── schemas/              # Pydantic validation schemas
│   └── tests/
│
├── amplify/                      # Backend infrastructure as code (AWS CDK)
│   └── backend.ts                # Lambda, API Gateway, S3, DynamoDB, KMS, IAM
├── frontend/amplify.jsonc        # AWS Amplify Gen 3 hosting config for the web app
│
├── docs/                         # Architecture & technical documentation
│   └── architecture/             # ARCHITECTURE.md & system diagrams
│
├── .github/                      # CI/CD Workflows
└── README.md
```

---

## Quick Start (Frontend Local Development)

### Prerequisites
- Node.js 18+ (tested on Node 20 / 23)
- npm or pnpm

### Running Locally

```bash
# 1. Navigate to frontend directory
cd frontend

# 2. Install dependencies
npm install

# 3. Configure local environment variables
cp .env.example .env

# 4. Start Vite development server
npm run dev
```

Visit `http://localhost:3000` to interact with the landing page, live document scanner preview, and search sandbox.

### AWS Amplify Deployment

InvoiceIndex deploys in two parts:

| Part | What it is | How it deploys |
|---|---|---|
| Web app | React + Vite SPA in `frontend/` | **AWS Amplify Gen 3** (`aws amplifygen3`), configured by `frontend/amplify.jsonc` |
| Backend | Lambda, API Gateway, DynamoDB, S3, KMS, Secrets Manager in `amplify/backend.ts` | Live AWS CloudFormation stack defined with AWS CDK |

The backend stays on its CDK stack because Amplify Gen 3's built-in backend is managed Postgres with its own auth. It has no Lambda, API Gateway or DynamoDB, so moving to it would mean rewriting the backend and migrating every table. The web app calls the existing API through `VITE_API_BASE_URL`.

#### Deploy the web app (Amplify Gen 3)

The Gen 3 app `invoiceindex` is connected to this GitHub repository. A push or merge to `main` deploys production at https://invoiceindex.amplify.app; a push to any other branch deploys the `preview` environment. Git deploys read `amplify.jsonc` at the repository root (build commands run in `frontend/`); `frontend/amplify.jsonc` is the same config for manual CLI deploys, so keep the two in sync.

Manual deploy from your machine, if needed:

```bash
cd frontend
aws amplifygen3 app list                      # checks credentials
aws amplifygen3 var set VITE_API_BASE_URL "https://<api-id>.execute-api.us-east-1.amazonaws.com/prod" -e preview -e production
aws amplifygen3 var set VITE_APP_NAME InvoiceIndex -e preview -e production
aws amplifygen3 var set VITE_ENABLE_DEMO_MODE false -e preview -e production
aws amplifygen3 deploy                        # deploys to preview and prints the URL
aws amplifygen3 deploy -e production          # production, once preview checks out
```

`VITE_*` variables are inlined at build time, so redeploy after changing one. `spa_fallback` in `amplify.jsonc` serves `index.html` for client routes such as `/dashboard`.

#### Deploy the backend (CDK stack)

The backend runs as a CloudFormation stack defined in `amplify/backend.ts`, with termination protection on. Pushes to `main` deploy only the web app; the backend has no automatic pipeline. Lambdas use Amazon Bedrock `us.amazon.nova-lite-v1:0` in `us-east-1`. Custom JWT authentication is used, and no AWS Cognito.

### Building and Verifying Locally

```bash
# Frontend production build
npm run build

# Backend CDK TypeScript validation
npx tsc --noEmit --module nodenext --moduleResolution nodenext --target es2022 amplify/backend.ts

# Complete backend test suite
cd backend
.venv/bin/python -m pytest tests

# Confirm a public deployment route
curl -I https://invoiceindex.amplify.app
```

## Measurable Example Workflow

A finance or operations worker can demonstrate InvoiceIndex with one real invoice:

1. Upload a PDF or image containing a vendor name and 20% VAT.
2. Wait for Amazon Bedrock extraction to complete.
3. Search for the vendor, VAT rate, invoice number, issue date, SKU, or total.
4. Open the invoice detail view and compare extracted fields with the original document.
5. Export the matching invoice data as CSV or PDF after selecting columns.

This produces a repeatable proof of workplace value: one invoice becomes searchable, reviewable, tax-visible, and exportable.

## Estimated Running Cost

InvoiceIndex is designed for serverless, low idle-cost operation, but it is not free. Amazon Bedrock inference is the largest variable cost. A small deployment typically incurs additional modest charges for Amplify Hosting, Lambda execution, API Gateway requests, S3 storage and requests, DynamoDB usage, KMS, and Secrets Manager.

A practical starting estimate is approximately **$10–$55 per month** for limited usage, depending on invoice volume and Bedrock model selection. AWS Cost Explorer and budgets should be used for exact tracking. The three-successful-upload UTC daily quota and failure/cancellation quota release help prevent unintended AI-token consumption.

## Submission Evidence and Public Routes

- [AWS Agent Toolkit and Amplify proof](docs/hackathon/agent-toolkit-proof.md)
- [Submission evidence page](/submission-evidence)
- [Invoice processing use cases](https://invoiceindex.amplify.app/invoiceindex-invoice-intelligency-tool-use-cases)

---

## Documentation

Detailed architecture specifications, component breakdowns, and data schemas can be reviewed in:
- [docs/architecture/ARCHITECTURE.md](docs/architecture/ARCHITECTURE.md)
- [AWS Amplify deployment guide](amplify.md)

---

## License

This project is licensed under the [Apache License 2.0](LICENSE).


- Remining works 
    - exraction correction (write back if anythign is worng)
    - independult progress on bulk upload
    - if possible, upload and extraction proscess isolation 
    