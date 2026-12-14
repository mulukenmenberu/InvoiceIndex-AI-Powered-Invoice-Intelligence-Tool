# InvoiceIndex Backend

Serverless Python backend for **InvoiceIndex — AI-Powered Invoice Intelligence & Content-Based Search Platform**.

Built on **AWS Lambda**, **Amazon Bedrock (Claude Vision)**, **Amazon DynamoDB**, and **Amazon S3** with **AWS Lambda Powertools**.

---

## Architecture & Features

- **Decoupled Serverless Functions:** Independently deployable AWS Lambda functions handling authentication, upload initiation, async OCR extraction, content search, and document management.
- **Custom JWT Authentication:** Fast, serverless authentication using PBKDF2 password hashing and HMAC-SHA256 JWTs stored directly in DynamoDB—no AWS Cognito lock-in.
- **Direct S3 Streaming via Presigned URLs:** Large invoice PDFs and high-resolution camera photos stream straight from the browser to private S3 storage via short-lived presigned `PUT` URLs.
- **Asynchronous AI Extraction:** S3 `s3:ObjectCreated` notifications trigger the `process_invoice` Lambda, invoking Amazon Bedrock multi-modal models for zero-template OCR, layout understanding, and structured extraction.
- **Sub-Second Content Search:** Search across invoice vendors, invoice IDs, line-item descriptions, and tax rates via indexed tokens in DynamoDB.

---

## Directory Structure

```
backend/
├── src/
│   ├── core/                     # Centralized settings & Powertools logger
│   │   ├── config.py             # Pydantic Settings (.env support)
│   │   └── logging.py            # Powertools Logger, Tracer, Metrics
│   ├── functions/                # Lambda function handlers
│   │   ├── auth/                 # POST /auth/register, POST /auth/login, GET /auth/me
│   │   ├── upload_invoice/       # POST /invoices/upload (presigned PUT URL)
│   │   ├── process_invoice/      # S3 ObjectCreated event trigger -> Bedrock AI
│   │   ├── search_invoices/      # GET /invoices/search (content & token search)
│   │   ├── get_invoice/          # GET /invoices/{id} (details + presigned GET URL)
│   │   └── delete_invoice/       # DELETE /invoices/{id} (DynamoDB & S3 cleanup)
│   ├── models/                   # Domain entities (Invoice, User)
│   ├── schemas/                  # Pydantic validation schemas
│   ├── repositories/             # DynamoDB data access layer
│   │   ├── invoice_repo.py
│   │   └── user_repo.py
│   ├── services/                 # Business logic & AWS integrations
│   │   ├── aws/client_factory.py # Centralized Boto3 client/resource factory
│   │   ├── storage/s3_service.py # S3 presigned URLs & byte streaming
│   │   ├── bedrock/              # Multi-modal Claude Vision prompt & parser
│   │   ├── invoice/              # Upload & search orchestrators
│   │   └── auth/                 # Password hashing & JWT generation
│   └── utils/
│       ├── responses.py          # API Gateway CORS response helpers
│       └── security.py           # PBKDF2 hash & JWT token helpers
├── tests/                        # Pytest unit & integration test suite
├── .env.example
├── pyproject.toml
├── requirements.txt
└── README.md
```

---

## Local Development & Setup

### 1. Create a Python Virtual Environment

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
```

### 2. Install Dependencies

```bash
pip install -r requirements.txt
```

### 3. Environment Configuration

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Key environment variables:
- `AWS_REGION`: AWS region for S3 and DynamoDB (e.g. `us-east-1`).
- `S3_INVOICE_BUCKET`: Private S3 bucket storing raw invoices.
- `DYNAMODB_INVOICE_TABLE`: DynamoDB table for structured invoice metadata.
- `DYNAMODB_USER_TABLE`: DynamoDB table for user credentials.
- `BEDROCK_MODEL_ID`: Amazon Bedrock model ID (`anthropic.claude-3-5-sonnet-20241022-v2:0`).
- `JWT_SECRET_SSM_PARAMETER`: AWS Systems Manager Parameter Store path for the JWT secret (e.g., `/invoicelens/dev/jwt_secret_key`), providing zero-cost ($0.00/mo) KMS-encrypted secret storage. (For local tests/dev, a safe default is used automatically when this is unset).

### Secret Storage Architecture (Zero Cost)

For production and staging deployments on AWS, secrets (such as the JWT signing key) should not be stored in plain text environment variables. InvoiceLens supports **AWS Systems Manager (SSM) Parameter Store (`SecureString`)**:
- **Cost:** $0.00 (Free Standard Tier allows up to 10,000 parameters and free standard throughput API calls).
- **Encryption:** Encrypted at rest via AWS Key Management Service (KMS) using the default AWS managed key (`alias/aws/ssm`).
- **How It Works:** When `JWT_SECRET_SSM_PARAMETER` is configured, the Lambda cold start fetches and decrypts the secret once via Boto3, caching it in memory so subsequent function invocations incur zero latency and zero additional AWS calls.

---

## Running Tests & Code Quality

### Run Unit Tests
```bash
pytest
```

### Run Linter (Ruff)
```bash
ruff check .
```

---

## Lambda Handlers Reference

| Lambda Function | Trigger | Endpoint / Event | Description |
| :--- | :--- | :--- | :--- |
| `auth` | API Gateway | `POST /auth/register`<br>`POST /auth/login`<br>`GET /auth/me` | User registration, password verification, and JWT session token generation. |
| `upload_invoice` | API Gateway | `POST /invoices/upload` | Validates file format and generates a 15-minute presigned S3 `PUT` URL. |
| `process_invoice` | S3 Event | `s3:ObjectCreated:*` | Triggered when file lands in `raw/` prefix; calls Bedrock Vision and persists JSON into DynamoDB. |
| `search_invoices` | API Gateway | `GET /invoices/search?q={query}` | Searches tokenized content and line items in DynamoDB; returns presigned `GET` URLs for document preview. |
| `get_invoice` | API Gateway | `GET /invoices/{id}` | Fetches invoice by ID and attaches a temporary presigned `GET` URL. |
| `delete_invoice` | API Gateway | `DELETE /invoices/{id}` | Removes invoice record from DynamoDB and deletes raw file from S3. |
