# AWS Agent Toolkit and AWS Amplify Proof

## Status

InvoiceIndex used **Kiro as the agentic development tool**, with **AWS Agent Toolkit** and the **AWS Amplify skill** while creating and refining the AWS Amplify backend and deployment configuration.

This file separates verified repository evidence from evidence that requires a personal screenshot or external deployment record.

## Installation Proof

The AWS Amplify skill was identified as an available AWS skill through AWS Agent Toolkit inside the Kiro agentic development environment.

Verified screenshot:

- [`aws-amplify installed skills evidence`](./amplify-skill-installed.png)

The screenshot shows the Kiro skills directory with the AWS Amplify skill installed alongside other AWS skills, including `aws-bedrock`, `aws-amplify`, `aws-cdk`, `aws-containers`, `aws-database`, and `aws-serverless`.

## Verified Repository Evidence

The repository itself contains implementation evidence produced and refined with the Amplify workflow:

- [`amplify/backend.ts`](../../amplify/backend.ts) — Amplify/CDK infrastructure definition for KMS, S3, DynamoDB, Secrets Manager, Lambda, API Gateway, and S3 event processing.
- [`frontend/amplify.jsonc`](../../frontend/amplify.jsonc) — Amplify Gen 3 hosting configuration for the web app (build, output directory, SPA fallback).
- [`amplify.yml`](../../amplify.yml) — backend pipeline build specification for the CDK stack.
- [`package.json`](../../package.json) — Amplify CLI and AWS CDK dependencies.
- [`frontend/public/main-logo.png`](../../frontend/public/main-logo.png) — application logo asset.
- [`frontend/public/main-text.png`](../../frontend/public/main-text.png) — application wordmark asset.

## Infrastructure Areas Implemented

The Kiro agentic workflow, supported by AWS Agent Toolkit and the AWS Amplify skill, helped guide implementation of:

- A private KMS-encrypted S3 invoice bucket
- DynamoDB invoice and user tables
- A Secrets Manager JWT signing secret
- Six Lambda functions for authentication, upload, processing, search, retrieval, and deletion
- REST API routes in API Gateway
- Least-privilege IAM grants
- S3 object notifications for the invoice-processing Lambda
- Amplify pipeline deployment
- Frontend environment and API configuration
- Linux-compatible Lambda dependency packaging

## Verified Live Deployment Evidence

The following Amplify application URL returned HTTP `200` during verification:

- https://main.d3j2q56hnvqv77.amplifyapp.com

Deployment evidence should be retained by adding a screenshot of:

- The Amplify application dashboard
- The `main` branch deployment
- The successful pipeline or build status
- The Amplify-provisioned resources

Suggested file: `docs/hackathon/amplify-deployment.png`

## How to Verify the Repository

```bash
npm install
npx tsc --noEmit --module nodenext --moduleResolution nodenext --target es2022 amplify/backend.ts
npm run build
cd backend
.venv/bin/python -m pytest tests
```

## Git Evidence

Recent repository commits include the Amplify deployment, React dashboard, branding, and feature changes:

```bash
git --no-pager log -5 --pretty=format:'%h %s'
```

This provides a repository-level record that the implementation was committed incrementally.

## Honest Submission Statement

Recommended submission text:

> The AWS Amplify skill was available in AWS Agent Toolkit inside Kiro and was used to guide and refine InvoiceIndex's Amplify backend and deployment setup. Repository evidence includes `frontend/amplify.jsonc` (Amplify Gen 3 hosting), `amplify/backend.ts`, `amplify.yml`, the Lambda and AWS resource definitions, and the successful Amplify Gen 3 deployment.

Do not claim that the Agent Toolkit provisioned resources by itself. The repository, build process, AWS credentials, and deployment workflow performed the real infrastructure provisioning.
