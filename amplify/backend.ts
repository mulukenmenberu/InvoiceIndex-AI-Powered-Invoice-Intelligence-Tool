/**
 * InvoiceIndex backend infrastructure (AWS CDK).
 *
 * This is the source of record for the live CloudFormation stack
 * `amplify-d3j2q56hnvqv77-main-branch-366a55daba` (termination protection on).
 * The web app is hosted separately on AWS Amplify Gen 3 (frontend/amplify.jsonc).
 * Do not run `npx ampx sandbox`: it creates a second, separate stack.
 * 
 * Lambda packaging strategy (no Docker required):
 *   The build runs `pip install -r backend/requirements.txt`
 *   into `backend/dist/` and copies `backend/src` there BEFORE CDK runs.
 *   Every Lambda is created with lambda.Code.fromAsset('backend/dist') so CDK
 *   just zips a pre-built directory — zero Docker dependency.
 */
import * as cdk from 'aws-cdk-lib';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as kms from 'aws-cdk-lib/aws-kms';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as s3Notifications from 'aws-cdk-lib/aws-s3-notifications';
import * as secretsmanager from 'aws-cdk-lib/aws-secretsmanager';
import { defineBackend } from '@aws-amplify/backend';

const backend = defineBackend({});
const stack = backend.createStack('InvoiceIndexResources');

const bedrockModelId = process.env.BEDROCK_MODEL_ID ?? 'us.amazon.nova-lite-v1:0';
const bedrockRegion  = process.env.BEDROCK_REGION  ?? 'us-east-1';

if (!bedrockRegion)  throw new Error('BEDROCK_REGION must be set in the Amplify environment variables');

// ── Infrastructure ────────────────────────────────────────────────────────────

const encryptionKey = new kms.Key(stack, 'InvoiceIndexEncryptionKey', {
  enableKeyRotation: true,
  description: 'Encrypts InvoiceIndex application data',
});

const invoicesBucket = new s3.Bucket(stack, 'InvoiceIndexInvoicesBucket', {
  encryption: s3.BucketEncryption.KMS,
  encryptionKey,
  blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
  enforceSSL: true,
  cors: [{
    allowedMethods: [s3.HttpMethods.GET, s3.HttpMethods.PUT, s3.HttpMethods.HEAD],
    allowedOrigins: ['*'],
    allowedHeaders: ['*'],
    maxAge: 3600,
  }],
  removalPolicy: cdk.RemovalPolicy.RETAIN,
});

const usersTable = new dynamodb.Table(stack, 'InvoiceIndexUsersTableV2', {
  partitionKey: { name: 'pk', type: dynamodb.AttributeType.STRING },
  sortKey:      { name: 'sk', type: dynamodb.AttributeType.STRING },
  encryption: dynamodb.TableEncryption.CUSTOMER_MANAGED,
  encryptionKey,
  billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
  pointInTimeRecoverySpecification: { pointInTimeRecoveryEnabled: true },
  removalPolicy: cdk.RemovalPolicy.RETAIN,
});
// GSI1 (gsi1pk/gsi1sk) is managed by the existing deployment workflow.
// It must exist for email lookup; add it during a fresh table deployment.

const invoicesTable = new dynamodb.Table(stack, 'InvoiceIndexInvoicesTable', {
  partitionKey: { name: 'pk', type: dynamodb.AttributeType.STRING },
  sortKey:      { name: 'sk', type: dynamodb.AttributeType.STRING },
  encryption: dynamodb.TableEncryption.CUSTOMER_MANAGED,
  encryptionKey,
  billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
  pointInTimeRecoverySpecification: { pointInTimeRecoveryEnabled: true },
  removalPolicy: cdk.RemovalPolicy.RETAIN,
});

const jwtSecret = new secretsmanager.Secret(stack, 'InvoiceIndexJwtSecret', {
  description: 'JWT signing secret for InvoiceIndex custom authentication',
  generateSecretString: {
    secretStringTemplate: '{}',
    generateStringKey: 'secret',
    passwordLength: 64,
    excludePunctuation: true,
  },
  encryptionKey,
});

// ── Lambda code asset ────────────────────────────────────────────────────────
// backend/dist/ must be built before CDK runs:
//   pip install -r backend/requirements.txt -t backend/dist/
//   cp -r backend/src backend/dist/src
// No Docker bundling — CDK just zips the pre-built directory.
const lambdaCode = lambda.Code.fromAsset('backend/dist');

const commonEnv = {
  APP_ENV:               'staging',
  AWS_ACCOUNT_REGION:    stack.region,
  S3_INVOICE_BUCKET:     invoicesBucket.bucketName,
  DYNAMODB_INVOICE_TABLE: invoicesTable.tableName,
  DYNAMODB_USER_TABLE:   usersTable.tableName,
  JWT_SECRET_NAME:       jwtSecret.secretName,
  BEDROCK_MODEL_ID:      bedrockModelId,
  BEDROCK_REGION:        bedrockRegion,
  POWERTOOLS_SERVICE_NAME: 'invoiceindex-backend',
};

function makeHandler(
  id: string,
  handlerModule: string,
  overrides: Partial<lambda.FunctionProps> = {},
): lambda.Function {
  return new lambda.Function(stack, id, {
    runtime:     lambda.Runtime.PYTHON_3_11,
    code:        lambdaCode,
    handler:     handlerModule,   // e.g. "src.functions.auth.handler.handler"
    timeout:     cdk.Duration.seconds(30),
    memorySize:  1024,
    environment: commonEnv,
    ...overrides,
  });
}

const authFunction    = makeHandler('InvoiceIndexAuthFunction',    'src.functions.auth.handler.handler');
const uploadFunction  = makeHandler('InvoiceIndexUploadFunction',  'src.functions.upload_invoice.handler.handler');
const processFunction = makeHandler('InvoiceIndexProcessFunction', 'src.functions.process_invoice.handler.handler', {
  timeout:    cdk.Duration.seconds(120),
  memorySize: 2048,
});
const searchFunction  = makeHandler('InvoiceIndexSearchFunction',  'src.functions.search_invoices.handler.handler');
const getFunction     = makeHandler('InvoiceIndexGetFunction',     'src.functions.get_invoice.handler.handler');
const deleteFunction  = makeHandler('InvoiceIndexDeleteFunction',  'src.functions.delete_invoice.handler.handler');

// ── IAM grants ───────────────────────────────────────────────────────────────

const allFunctions = [authFunction, uploadFunction, processFunction, searchFunction, getFunction, deleteFunction];

for (const fn of allFunctions) {
  invoicesBucket.grantReadWrite(fn);
  usersTable.grantReadWriteData(fn);
  invoicesTable.grantReadWriteData(fn);
  jwtSecret.grantRead(fn);
  encryptionKey.grantDecrypt(fn);
  // Grant access to the out-of-band GSI1 on the users table
  // (grantReadWriteData only covers the base table ARN, not indexes)
  fn.addToRolePolicy(new iam.PolicyStatement({
    actions: ['dynamodb:Query', 'dynamodb:GetItem', 'dynamodb:Scan', 'dynamodb:BatchGetItem'],
    resources: [`${usersTable.tableArn}/index/GSI1`],
  }));
  fn.addToRolePolicy(new iam.PolicyStatement({
    actions:   ['bedrock:InvokeModel', 'bedrock:InvokeModelWithResponseStream'],
    resources: ['*'],
  }));
}

// ── S3 trigger ───────────────────────────────────────────────────────────────

invoicesBucket.addEventNotification(
  s3.EventType.OBJECT_CREATED,
  new s3Notifications.LambdaDestination(processFunction),
  { prefix: 'raw/' },
);

// ── API Gateway ───────────────────────────────────────────────────────────────

const api = new apigateway.RestApi(stack, 'InvoiceIndexApi', {
  restApiName: 'InvoiceIndex',
  deployOptions: { stageName: 'prod' },
  defaultCorsPreflightOptions: {
    allowOrigins: apigateway.Cors.ALL_ORIGINS,
    allowMethods: apigateway.Cors.ALL_METHODS,
    allowHeaders: ['Content-Type', 'Authorization'],
  },
});

function addRoute(path: string, method: string, fn: lambda.Function) {
  const parts = path.split('/').filter(Boolean);
  let resource = api.root;
  for (const part of parts) {
    resource = resource.getResource(part) ?? resource.addResource(part);
  }
  resource.addMethod(method, new apigateway.LambdaIntegration(fn));
}

addRoute('auth/login',            'POST',   authFunction);
addRoute('auth/register',         'POST',   authFunction);
addRoute('auth/signup',           'POST',   authFunction);
addRoute('auth/me',               'GET',    authFunction);
addRoute('auth/password', 'PUT', authFunction);
addRoute('invoices/upload',       'POST',   uploadFunction);
addRoute('invoices/upload/cancel', 'POST', uploadFunction);
addRoute('invoices/quota', 'GET', uploadFunction);
addRoute('invoices/search',       'GET',    searchFunction);
addRoute('invoices',              'GET',    searchFunction);
addRoute('invoices/{invoiceId}',  'GET',    getFunction);
addRoute('invoices/{invoiceId}/review', 'PUT', getFunction);
addRoute('invoices/{invoiceId}',  'DELETE', deleteFunction);

// ── Outputs (the apiUrl is set as VITE_API_BASE_URL on the Gen 3 app) ──────────

backend.addOutput({
  custom: {
    apiUrl:             api.url,
    invoicesBucketName: invoicesBucket.bucketName,
    usersTableName:     usersTable.tableName,
    invoicesTableName:  invoicesTable.tableName,
  },
});
