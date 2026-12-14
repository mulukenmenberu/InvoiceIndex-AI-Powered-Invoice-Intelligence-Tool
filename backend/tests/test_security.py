"""Unit tests for password hashing and JWT token handling."""

from src.utils.security import (
    create_access_token,
    decode_access_token,
    extract_bearer_token,
    hash_password,
    verify_password,
)


def test_password_hashing_and_verification() -> None:
    password = "SuperSecretPassword123!"
    hashed = hash_password(password)

    assert hashed != password
    assert ":" in hashed
    assert verify_password(password, hashed) is True
    assert verify_password("WrongPassword!", hashed) is False


def test_jwt_creation_and_decoding() -> None:
    user_id = "usr-test-123"
    email = "test@invoiceindex.io"

    token = create_access_token(user_id=user_id, email=email, plan_tier="pro")
    assert isinstance(token, str)

    payload = decode_access_token(token)
    assert payload is not None
    assert payload["sub"] == user_id
    assert payload["email"] == email
    assert payload["plan_tier"] == "pro"


def test_jwt_invalid_token() -> None:
    assert decode_access_token("invalid-garbage-token") is None


def test_extract_bearer_token() -> None:
    event_upper = {"headers": {"Authorization": "Bearer my-token-123"}}
    assert extract_bearer_token(event_upper) == "my-token-123"

    event_lower = {"headers": {"authorization": "Bearer lower-token-456"}}
    assert extract_bearer_token(event_lower) == "lower-token-456"

    event_empty = {"headers": {}}
    assert extract_bearer_token(event_empty) is None


def test_get_authenticated_user_id() -> None:
    from src.utils.security import get_authenticated_user_id

    # 1. Unauthenticated event
    assert get_authenticated_user_id({}) is None
    assert get_authenticated_user_id({"headers": {}}) is None

    # 2. Bearer token in header
    token = create_access_token(user_id="user-xyz-100", email="test@example.com")
    assert get_authenticated_user_id({"headers": {"Authorization": f"Bearer {token}"}}) == "user-xyz-100"

    # 3. Invalid token in header
    assert get_authenticated_user_id({"headers": {"Authorization": "Bearer bad-token"}}) is None

    # 4. API Gateway authorizer claims
    event_claims = {
        "requestContext": {
            "authorizer": {
                "claims": {"sub": "user-from-cognito-claims"}
            }
        }
    }
    assert get_authenticated_user_id(event_claims) == "user-from-cognito-claims"

    # 5. API Gateway Lambda authorizer principalId
    event_principal = {
        "requestContext": {
            "authorizer": {
                "principalId": "user-from-principal"
            }
        }
    }
    assert get_authenticated_user_id(event_principal) == "user-from-principal"


def test_settings_rejects_insecure_jwt_secret_in_production() -> None:
    import pytest
    from pydantic import ValidationError

    from src.core.config import Settings

    # Default secret in production should be rejected
    with pytest.raises(ValidationError, match="Insecure or default jwt_secret_key"):
        Settings(
            app_env="production",
            jwt_secret_key="dev-secret-key-replace-in-production-environment-32chars",
            s3_invoice_bucket="prod-invoices-123",
            dynamodb_invoice_table="prod-invoices-table",
            dynamodb_user_table="prod-users-table",
            cors_allowed_origins="https://app.invoicelens.com",
        )

    # Short secret in production should be rejected
    with pytest.raises(ValidationError, match="Insecure or default jwt_secret_key"):
        Settings(
            app_env="production",
            jwt_secret_key="too-short-secret",
            s3_invoice_bucket="prod-invoices-123",
            dynamodb_invoice_table="prod-invoices-table",
            dynamodb_user_table="prod-users-table",
            cors_allowed_origins="https://app.invoicelens.com",
        )

    # Insecure secret in staging should be rejected
    with pytest.raises(ValidationError, match="Insecure or default jwt_secret_key"):
        Settings(
            app_env="staging",
            jwt_secret_key="dev-secret-key-replace-in-production-environment-32chars",
        )

    # Default secret allowed in local development
    dev_settings = Settings(
        app_env="development",
        jwt_secret_key="dev-secret-key-replace-in-production-environment-32chars",
    )
    assert dev_settings.app_env == "development"

    # Production requires non-dev infrastructure resources
    with pytest.raises(ValidationError, match="s3_invoice_bucket"):
        Settings(
            app_env="production",
            jwt_secret_key="a-secure-production-jwt-secret-with-more-than-32-chars",
            s3_invoice_bucket="invoiceindex-invoices-dev",
            dynamodb_invoice_table="prod-invoices-table",
            dynamodb_user_table="prod-users-table",
            cors_allowed_origins="https://app.invoicelens.com",
        )

    # Production rejects wildcard CORS
    with pytest.raises(ValidationError, match="Wildcard CORS origin"):
        Settings(
            app_env="production",
            jwt_secret_key="a-secure-production-jwt-secret-with-more-than-32-chars",
            s3_invoice_bucket="prod-invoices-123",
            dynamodb_invoice_table="prod-invoices-table",
            dynamodb_user_table="prod-users-table",
            cors_allowed_origins="*",
        )

    # Valid production settings pass
    prod_settings = Settings(
        app_env="production",
        jwt_secret_key="a-secure-production-jwt-secret-with-more-than-32-chars",
        s3_invoice_bucket="prod-invoices-123",
        dynamodb_invoice_table="prod-invoices-table",
        dynamodb_user_table="prod-users-table",
        cors_allowed_origins="https://app.invoicelens.com",
    )
    assert prod_settings.app_env == "production"


def test_settings_resolves_jwt_secret_from_ssm_parameter_store() -> None:
    import boto3
    from moto import mock_aws

    from src.core.config import Settings
    from src.services.aws.client_factory import get_ssm_client

    param_name = "/invoicelens/production/jwt_secret_key"
    secure_secret_value = "super-secret-production-jwt-key-with-more-than-32-characters!"

    with mock_aws():
        ssm = boto3.client("ssm", region_name="us-east-1")
        ssm.put_parameter(
            Name=param_name,
            Value=secure_secret_value,
            Type="SecureString",
        )

        settings = Settings(
            app_env="production",
            jwt_secret_ssm_parameter=param_name,
            s3_invoice_bucket="prod-invoices-bucket",
            dynamodb_invoice_table="prod-invoices-table",
            dynamodb_user_table="prod-users-table",
            cors_allowed_origins="https://app.invoicelens.com",
        )

        assert settings.jwt_secret_key == secure_secret_value
        assert settings.app_env == "production"

        client = get_ssm_client()
        assert client is not None


def test_settings_ssm_parameter_store_nonexistent_fails_fast() -> None:
    import pytest
    from moto import mock_aws
    from pydantic import ValidationError

    from src.core.config import Settings

    with mock_aws():
        with pytest.raises(ValidationError, match="Failed to fetch jwt_secret_key from SSM Parameter"):
            Settings(
                app_env="production",
                jwt_secret_ssm_parameter="/invoicelens/nonexistent/param",
                s3_invoice_bucket="prod-invoices-bucket",
                dynamodb_invoice_table="prod-invoices-table",
                dynamodb_user_table="prod-users-table",
                cors_allowed_origins="https://app.invoicelens.com",
            )

