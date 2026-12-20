"""Centralized Boto3 client and resource factory."""

from functools import lru_cache
from typing import Any

import boto3

from src.core.config import get_settings


@lru_cache
def get_boto3_session() -> boto3.Session:
    """Create or return cached Boto3 session."""
    settings = get_settings()
    return boto3.Session(region_name=settings.aws_region)


def get_s3_client() -> Any:
    """Return S3 client configured to use SigV4 signing.

    SigV4 is required for presigned PUT URLs targeting KMS-encrypted buckets.
    Without it boto3 defaults to SigV2 which S3 rejects with a 400.
    """
    session = get_boto3_session()
    return session.client(
        "s3",
        config=boto3.session.Config(signature_version="s3v4"),
    )


def get_dynamodb_resource() -> Any:
    """Return configured DynamoDB resource."""
    session = get_boto3_session()
    return session.resource("dynamodb")


def get_dynamodb_client() -> Any:
    """Return configured DynamoDB client."""
    session = get_boto3_session()
    return session.client("dynamodb")


def get_bedrock_runtime_client() -> Any:
    """Return configured Bedrock Runtime client."""
    settings = get_settings()
    session = get_boto3_session()
    return session.client("bedrock-runtime", region_name=settings.bedrock_region)


def get_ssm_client() -> Any:
    """Return configured Systems Manager (SSM) client."""
    session = get_boto3_session()
    return session.client("ssm")
