<div align="center">

# InvoiceIndex

### AI-Powered Invoice Intelligence & Content-Based Search Platform

Serverless AI invoice processing on AWS: upload invoices, extract structured line items with Amazon Bedrock, and search instantly across every word and tax breakdown.

[![License: Apache 2.0](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](LICENSE)
[![React](https://img.shields.io/badge/Frontend-React%2018%20%2B%20TypeScript-61dafb.svg)](frontend/)
[![AWS](https://img.shields.io/badge/Cloud-AWS%20Amplify-ff9900.svg)](amplify/)
[![AI](https://img.shields.io/badge/AI-Amazon%20Bedrock%20Claude%20Vision-8b5cf6.svg)](docs/architecture/ARCHITECTURE.md)

</div>

---

## Architecture Overview

InvoiceIndex connects a modern React web frontend to an event-driven AWS serverless backend. Uploaded invoices are processed through multi-modal AI models on Amazon Bedrock without complex queuing overhead or third-party auth lock-in.

<div align="center">
  <img src="frontend/public/invoiceindex-architecture.gif" alt="InvoiceIndex Cloud Architecture Diagram" width="100%" />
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
├── amplify/                      # AWS Amplify Gen 2 infrastructure
│   └── backend.ts                # Lambda, API Gateway, S3, DynamoDB, KMS, IAM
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

1. Push the repository to GitHub and create a Git-based app in the AWS Amplify console.
2. Add the repository root as the build settings root. Amplify will use `amplify.yml` and deploy `amplify/backend.ts`.
3. Set `VITE_API_BASE_URL` to the deployed API Gateway URL in Amplify environment variables.
4. Enable Amazon Bedrock model access for the configured Claude model in the deployed AWS region.

The Amplify backend provisions API Gateway, Lambda, S3, DynamoDB, KMS, IAM, Secrets Manager, S3 event notifications, and frontend hosting. The custom JWT authentication is kept separate and does not require AWS Cognito.

### Building for Production

```bash
cd frontend
npm run build
```

---

## Documentation

Detailed architecture specifications, component breakdowns, and data schemas can be reviewed in:
- [docs/architecture/ARCHITECTURE.md](docs/architecture/ARCHITECTURE.md)

---

## License

This project is licensed under the [MIT License](LICENSE).
