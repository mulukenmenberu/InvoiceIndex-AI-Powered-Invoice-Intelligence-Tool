"""Centralized environment configuration management using Pydantic Settings."""

from functools import lru_cache
from typing import Literal

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

INSECURE_OR_DEFAULT_JWT_SECRETS: set[str] = {
    "dev-secret-key-replace-in-production-environment-32chars",
    "secret",
    "secretkey",
    "changeme",
    "admin",
    "password",
    "12345678",
}


class Settings(BaseSettings):
    """Application configuration loaded from environment variables."""

    # Application details
    app_name: str = "InvoiceIndex"
    app_env: Literal["development", "staging", "production", "test"] = "development"
    log_level: str = "INFO"

    # AWS Infrastructure
    aws_region: str = "us-east-1"
    s3_invoice_bucket: str = "invoiceindex-invoices-dev"
    dynamodb_invoice_table: str = "invoiceindex-invoices-dev"
    dynamodb_user_table: str = "invoiceindex-users-dev"

    # Amazon Bedrock Vision Configuration
    bedrock_model_id: str = "anthropic.claude-3-5-sonnet-20241022-v2:0"
    bedrock_region: str = "us-east-1"

    # Security & Custom Lambda Authentication (no Cognito)
    jwt_secret_ssm_parameter: str | None = None
    jwt_secret_name: str | None = None
    jwt_secret_key: str = "dev-secret-key-replace-in-production-environment-32chars"
    jwt_algorithm: str = "HS256"
    jwt_expiration_minutes: int = 1440

    # S3 Presigned URLs
    presigned_url_expiration_seconds: int = 900

    # CORS
    cors_allowed_origins: str = "*"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    @model_validator(mode="after")
    def validate_production_and_security_settings(self) -> "Settings":
        """Reject insecure/default credentials outside local dev and validate production settings."""
        is_outside_local = self.app_env in ("production", "staging")

        # 1. JWT Secret Key Resolution (Secrets Manager or SSM Parameter Store)
        if self.jwt_secret_name:
            try:
                import boto3
                import json

                secrets_client = boto3.client("secretsmanager", region_name=self.aws_region)
                secret_resp = secrets_client.get_secret_value(SecretId=self.jwt_secret_name)
                secret_value = secret_resp["SecretString"]
                try:
                    secret_json = json.loads(secret_value)
                    self.jwt_secret_key = secret_json.get("secret", secret_value)
                except json.JSONDecodeError:
                    self.jwt_secret_key = secret_value
            except Exception as exc:
                raise ValueError(
                    f"Failed to fetch jwt_secret_key from Secrets Manager '{self.jwt_secret_name}': {exc}"
                ) from exc

        if self.jwt_secret_ssm_parameter:
            try:
                import boto3

                ssm_client = boto3.client("ssm", region_name=self.aws_region)
                param_resp = ssm_client.get_parameter(
                    Name=self.jwt_secret_ssm_parameter,
                    WithDecryption=True,
                )
                self.jwt_secret_key = param_resp["Parameter"]["Value"]
            except Exception as exc:
                raise ValueError(
                    f"Failed to fetch jwt_secret_key from SSM Parameter '{self.jwt_secret_ssm_parameter}': {exc}"
                ) from exc

        # 2. JWT Secret Key Validation
        if is_outside_local:
            secret = self.jwt_secret_key.strip()
            secret_lower = secret.lower()
            if (
                secret in INSECURE_OR_DEFAULT_JWT_SECRETS
                or "replace-in-production" in secret_lower
                or "dev-secret" in secret_lower
                or len(secret) < 32
            ):
                raise ValueError(
                    f"Insecure or default jwt_secret_key is prohibited in {self.app_env} environment. "
                    "A unique, cryptographically strong secret of at least 32 characters is required "
                    "(either via JWT_SECRET_KEY or SSM Parameter Store via JWT_SECRET_SSM_PARAMETER)."
                )

        # 3. Production infrastructure settings validation
        if self.app_env == "production":
            if not self.s3_invoice_bucket or self.s3_invoice_bucket.endswith("-dev"):
                raise ValueError(
                    f"Production environment requires an explicit non-dev s3_invoice_bucket (got '{self.s3_invoice_bucket}')."
                )

            if not self.dynamodb_invoice_table or self.dynamodb_invoice_table.endswith("-dev"):
                raise ValueError(
                    f"Production environment requires an explicit non-dev dynamodb_invoice_table (got '{self.dynamodb_invoice_table}')."
                )

            if not self.dynamodb_user_table or self.dynamodb_user_table.endswith("-dev"):
                raise ValueError(
                    f"Production environment requires an explicit non-dev dynamodb_user_table (got '{self.dynamodb_user_table}')."
                )

            if self.cors_allowed_origins == "*":
                raise ValueError(
                    "Wildcard CORS origin ('*') is prohibited in production environment. "
                    "Explicit allowed origin(s) must be specified."
                )

        # 4. Timeout & expiration sanity checks
        if self.jwt_expiration_minutes <= 0 or self.jwt_expiration_minutes > 43200:
            raise ValueError("jwt_expiration_minutes must be between 1 and 43200 (30 days)")

        if self.presigned_url_expiration_seconds <= 0 or self.presigned_url_expiration_seconds > 604800:
            raise ValueError("presigned_url_expiration_seconds must be between 1 and 604800 (7 days)")

        return self


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings singleton."""
    return Settings()


def validate_startup_settings() -> Settings:
    """Validate settings at service startup, failing fast on invalid configuration."""
    return get_settings()
