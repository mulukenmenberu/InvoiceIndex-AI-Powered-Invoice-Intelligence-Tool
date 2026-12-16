import * as cdk from 'aws-cdk-lib';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as kms from 'aws-cdk-lib/aws-kms';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as lambdaPython from '@aws-cdk/aws-lambda-python-alpha';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as s3Notifications from 'aws-cdk-lib/aws-s3-notifications';
import * as secretsmanager from 'aws-cdk-lib/aws-secretsmanager';
import { defineBackend } from '@aws-amplify/backend';

const backend = defineBackend({});
const stack = backend.createStack('InvoiceIndexResources');

const bedrockModelId = process.env.BEDROCK_MODEL_ID;
const bedrockRegion = process.env.BEDROCK_REGION;

if (!bedrockModelId) {
  throw new Error('BEDROCK_MODEL_ID must be set in the Amplify environment variables');
}
if (!bedrockRegion) {
  throw new Error('BEDROCK_REGION must be set in the Amplify environment variables');
}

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

const usersTable = new dynamodb.Table(stack, 'InvoiceIndexUsersTable', {
  partitionKey: { name: 'userId', type: dynamodb.AttributeType.STRING },
  encryption: dynamodb.TableEncryption.CUSTOMER_MANAGED,
  encryptionKey,
  billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
  pointInTimeRecoverySpecification: { pointInTimeRecoveryEnabled: true },
  removalPolicy: cdk.RemovalPolicy.RETAIN,
});

const invoicesTable = new dynamodb.Table(stack, 'InvoiceIndexInvoicesTable', {
  partitionKey: { name: 'pk', type: dynamodb.AttributeType.STRING },
  sortKey: { name: 'sk', type: dynamodb.AttributeType.STRING },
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

const commonLambdaProps: lambdaPython.PythonFunctionProps = {
  runtime: lambda.Runtime.PYTHON_3_11,
  entry: 'backend',
  index: 'src/functions/auth/handler.py',
  timeout: cdk.Duration.seconds(30),
  memorySize: 1024,
  environment: {
    APP_ENV: 'staging',
    AWS_REGION: stack.region,
    S3_INVOICE_BUCKET: invoicesBucket.bucketName,
    DYNAMODB_INVOICE_TABLE: invoicesTable.tableName,
    DYNAMODB_USER_TABLE: usersTable.tableName,
    JWT_SECRET_NAME: jwtSecret.secretName,
    BEDROCK_MODEL_ID: bedrockModelId,
    BEDROCK_REGION: bedrockRegion,
  },
  bundling: {
    // Install declared dependencies and copy only the application source tree.
    // The construct's default command rsyncs the entire entry directory, which
    // would package backend/.venv, caches, tests, and other local artifacts.
    command: [
      'bash',
      '-c',
      [
        'python -m pip install -r requirements.txt -t /asset-output',
        'cp -a /asset-input/src /asset-output/src',
        'find /asset-output/src -type d -name __pycache__ -exec rm -rf {} +',
        'find /asset-output -type f -name "*.pyc" -delete',
      ].join(' && '),
    ],
  },
};
const processOverrides = { timeout: cdk.Duration.seconds(120), memorySize: 2048 };

function pythonHandler(name: string, index: string, overrides?: { timeout?: cdk.Duration; memorySize?: number }) {
  return new lambdaPython.PythonFunction(stack, name, {
    ...commonLambdaProps,
    index,
    ...overrides,
  });
}

const authFunction = pythonHandler('InvoiceIndexAuthFunction', 'src/functions/auth/handler.py');
const uploadFunction = pythonHandler('InvoiceIndexUploadFunction', 'src/functions/upload_invoice/handler.py');
const processFunction = pythonHandler('InvoiceIndexProcessFunction', 'src/functions/process_invoice/handler.py', processOverrides);
const searchFunction = pythonHandler('InvoiceIndexSearchFunction', 'src/functions/search_invoices/handler.py');
const getFunction = pythonHandler('InvoiceIndexGetFunction', 'src/functions/get_invoice/handler.py');
const deleteFunction = pythonHandler('InvoiceIndexDeleteFunction', 'src/functions/delete_invoice/handler.py');

const functions = [authFunction, uploadFunction, processFunction, searchFunction, getFunction, deleteFunction];
for (const fn of functions) {
  invoicesBucket.grantReadWrite(fn);
  usersTable.grantReadWriteData(fn);
  invoicesTable.grantReadWriteData(fn);
  jwtSecret.grantRead(fn);
  // The JWT secret is encrypted with the custom CMK, so Lambda also needs
  // kms:Decrypt to read it at cold start.
  encryptionKey.grantDecrypt(fn);
  fn.addToRolePolicy(new iam.PolicyStatement({
    actions: ['bedrock:InvokeModel', 'bedrock:InvokeModelWithResponseStream'],
    resources: ['*'],
  }));
}

invoicesBucket.addEventNotification(
  s3.EventType.OBJECT_CREATED,
  new s3Notifications.LambdaDestination(processFunction),
  { prefix: 'raw/' },
);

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
    const childName = part.replace('{', '').replace('}', '');
    resource = resource.getResource(part) ?? resource.addResource(part);
  }
  resource.addMethod(method, new apigateway.LambdaIntegration(fn));
}

addRoute('auth/login', 'POST', authFunction);
addRoute('auth/register', 'POST', authFunction);
addRoute('auth/signup', 'POST', authFunction);
addRoute('auth/me', 'GET', authFunction);
addRoute('invoices/upload', 'POST', uploadFunction);
addRoute('invoices/search', 'GET', searchFunction);
addRoute('invoices', 'GET', searchFunction);
addRoute('invoices/{invoiceId}', 'GET', getFunction);
addRoute('invoices/{invoiceId}', 'DELETE', deleteFunction);

backend.addOutput({
  custom: {
    apiUrl: api.url,
    invoicesBucketName: invoicesBucket.bucketName,
    usersTableName: usersTable.tableName,
    invoicesTableName: invoicesTable.tableName,
  },
});
