"""Unit tests for Lambda function handlers."""

import json
from unittest.mock import MagicMock

from src.functions.auth.handler import handler as auth_handler
from src.functions.delete_invoice.handler import handler as delete_handler
from src.functions.get_invoice.handler import handler as get_handler
from src.functions.process_invoice.handler import handler as process_handler
from src.functions.search_invoices.handler import handler as search_handler
from src.functions.upload_invoice.handler import handler as upload_handler
from src.models.invoice import Invoice
from src.schemas.auth import TokenResponse
from src.schemas.invoice import InvoiceResponse, InvoiceUploadResponse, UploadQuotaResponse
from src.utils.security import create_access_token


def test_auth_handler_options_cors() -> None:
    event = {"httpMethod": "OPTIONS", "path": "/auth/login"}
    response = auth_handler(event)
    assert response["statusCode"] == 200
    assert "Access-Control-Allow-Origin" in response["headers"]


def test_auth_handler_register(monkeypatch) -> None:
    mock_auth = MagicMock()
    mock_auth.register.return_value = TokenResponse(
        access_token="mock-jwt-token",
        user_id="user-123",
        email="test@invoiceindex.io",
    )
    monkeypatch.setattr("src.functions.auth.handler.auth_service", mock_auth)

    event = {
        "httpMethod": "POST",
        "path": "/auth/register",
        "body": json.dumps({"email": "test@invoiceindex.io", "password": "Password123!"}),
    }
    response = auth_handler(event)
    assert response["statusCode"] == 201
    body = json.loads(response["body"])
    assert body["success"] is True
    assert body["data"]["access_token"] == "mock-jwt-token"


def test_upload_invoice_handler_unauthenticated() -> None:
    event = {
        "httpMethod": "POST",
        "body": json.dumps({"file_name": "receipt.pdf", "content_type": "application/pdf"}),
    }
    response = upload_handler(event)
    assert response["statusCode"] == 401
    body = json.loads(response["body"])
    assert body["success"] is False
    assert "Unauthorized" in body["error"]["message"]


def test_upload_invoice_handler_authenticated(monkeypatch) -> None:
    token = create_access_token(user_id="user-456", email="user@example.com")
    mock_service = MagicMock()
    mock_service.initiate_upload.return_value = InvoiceUploadResponse(
        invoice_id="inv-123",
        upload_url="https://s3.amazonaws.com/test-bucket/raw/user-456/inv-123.pdf?signature=xyz",
        s3_key="raw/user-456/inv-123.pdf",
        expires_in_seconds=900,
        quota=UploadQuotaResponse(date="2026-12-21", used=1, limit=3),
    )
    monkeypatch.setattr("src.functions.upload_invoice.handler.invoice_service", mock_service)

    event = {
        "httpMethod": "POST",
        "headers": {"Authorization": f"Bearer {token}"},
        "body": json.dumps({"file_name": "receipt.pdf", "content_type": "application/pdf"}),
    }
    response = upload_handler(event)
    assert response["statusCode"] == 201
    body = json.loads(response["body"])
    assert body["success"] is True
    assert "upload_url" in body["data"]
    mock_service.initiate_upload.assert_called_once_with(
        user_id="user-456",
        file_name="receipt.pdf",
        content_type="application/pdf",
    )


def test_search_invoices_handler_unauthenticated() -> None:
    event = {
        "httpMethod": "GET",
        "queryStringParameters": {"q": "EC2"},
    }
    response = search_handler(event)
    assert response["statusCode"] == 401
    body = json.loads(response["body"])
    assert body["success"] is False


def test_search_invoices_handler_authenticated(monkeypatch) -> None:
    token = create_access_token(user_id="user-456", email="user@example.com")
    mock_service = MagicMock()
    mock_service.search.return_value = MagicMock(
        model_dump=lambda: {"query": "EC2", "total_matches": 1, "items": []}
    )
    monkeypatch.setattr("src.functions.search_invoices.handler.search_service", mock_service)

    event = {
        "httpMethod": "GET",
        "headers": {"Authorization": f"Bearer {token}"},
        "queryStringParameters": {"q": "EC2"},
    }
    response = search_handler(event)
    assert response["statusCode"] == 200
    body = json.loads(response["body"])
    assert body["success"] is True
    assert body["data"]["query"] == "EC2"
    assert mock_service.search.call_args[1]["user_id"] == "user-456"


def test_get_invoice_handler_unauthenticated() -> None:
    event = {
        "httpMethod": "GET",
        "pathParameters": {"id": "inv-123"},
    }
    response = get_handler(event)
    assert response["statusCode"] == 401


def test_get_invoice_handler_authenticated(monkeypatch) -> None:
    token = create_access_token(user_id="user-456", email="user@example.com")
    mock_service = MagicMock()
    mock_service.get_invoice_details.return_value = InvoiceResponse(
        invoice_id="inv-123",
        user_id="user-456",
        invoice_number="INV-8842",
        vendor_name="AWS",
        issue_date="2024-08-15",
        currency="USD",
        subtotal=100.0,
        tax_amount=20.0,
        total_amount=120.0,
        status="PROCESSED",
        confidence_score=99.0,
        s3_key="raw/user-456/inv-123.pdf",
        created_at="2024-08-15T10:00:00Z",
    )
    monkeypatch.setattr("src.functions.get_invoice.handler.invoice_service", mock_service)

    event = {
        "httpMethod": "GET",
        "headers": {"Authorization": f"Bearer {token}"},
        "pathParameters": {"id": "inv-123"},
    }
    response = get_handler(event)
    assert response["statusCode"] == 200
    body = json.loads(response["body"])
    assert body["data"]["invoice_id"] == "inv-123"
    mock_service.get_invoice_details.assert_called_once_with(user_id="user-456", invoice_id="inv-123")


def test_delete_invoice_handler_unauthenticated() -> None:
    event = {
        "httpMethod": "DELETE",
        "pathParameters": {"id": "inv-123"},
    }
    response = delete_handler(event)
    assert response["statusCode"] == 401


def test_delete_invoice_handler_authenticated(monkeypatch) -> None:
    token = create_access_token(user_id="user-456", email="user@example.com")
    mock_service = MagicMock()
    mock_service.delete_invoice.return_value = True
    monkeypatch.setattr("src.functions.delete_invoice.handler.invoice_service", mock_service)

    event = {
        "httpMethod": "DELETE",
        "headers": {"Authorization": f"Bearer {token}"},
        "pathParameters": {"id": "inv-123"},
    }
    response = delete_handler(event)
    assert response["statusCode"] == 200
    body = json.loads(response["body"])
    assert body["data"]["deleted"] is True
    mock_service.delete_invoice.assert_called_once_with(user_id="user-456", invoice_id="inv-123")


def test_authorizer_context_fallback(monkeypatch) -> None:
    """Verify that user_id from API Gateway authorizer claims is used when present."""
    mock_service = MagicMock()
    mock_service.get_invoice_details.return_value = InvoiceResponse(
        invoice_id="inv-123",
        user_id="auth-sub-789",
        invoice_number="INV-8842",
        vendor_name="AWS",
        issue_date="2024-08-15",
        currency="USD",
        subtotal=100.0,
        tax_amount=20.0,
        total_amount=120.0,
        status="PROCESSED",
        confidence_score=99.0,
        s3_key="raw/auth-sub-789/inv-123.pdf",
        created_at="2024-08-15T10:00:00Z",
    )
    monkeypatch.setattr("src.functions.get_invoice.handler.invoice_service", mock_service)

    event = {
        "httpMethod": "GET",
        "requestContext": {
            "authorizer": {
                "claims": {"sub": "auth-sub-789"}
            }
        },
        "pathParameters": {"id": "inv-123"},
    }
    response = get_handler(event)
    assert response["statusCode"] == 200
    mock_service.get_invoice_details.assert_called_once_with(user_id="auth-sub-789", invoice_id="inv-123")


def test_process_invoice_s3_event(monkeypatch) -> None:
    mock_service = MagicMock()
    mock_service.process_s3_document.return_value = Invoice(
        invoice_id="inv-test",
        user_id="user-1",
        s3_key="raw/user-1/inv-test.pdf",
        file_name="inv-test.pdf",
        content_type="application/pdf",
        status="PROCESSED",
    )
    monkeypatch.setattr("src.functions.process_invoice.handler.invoice_service", mock_service)

    s3_event = {
        "Records": [
            {
                "eventSource": "aws:s3",
                "s3": {
                    "bucket": {"name": "test-bucket"},
                    "object": {"key": "raw%2Fuser-1%2Finv-test.pdf"},
                },
            }
        ]
    }
    response = process_handler(s3_event)
    assert response["statusCode"] == 200
    assert response["processed_count"] == 1
    assert response["processed_keys"] == ["raw/user-1/inv-test.pdf"]


def test_auth_handler_change_password(monkeypatch) -> None:
    """Password change route verifies the bearer token and delegates securely."""
    token = create_access_token(user_id="user-password", email="password@example.com")
    mock_auth = MagicMock()
    monkeypatch.setattr("src.functions.auth.handler.auth_service", mock_auth)

    event = {
        "httpMethod": "PUT",
        "path": "/auth/password",
        "headers": {"Authorization": f"Bearer {token}"},
        "body": json.dumps({
            "current_password": "OldPassword123!",
            "new_password": "NewPassword456!",
        }),
    }
    response = auth_handler(event)

    assert response["statusCode"] == 200
    assert json.loads(response["body"])["data"]["password_changed"] is True
    mock_auth.change_password.assert_called_once_with(
        "user-password",
        "OldPassword123!",
        "NewPassword456!",
    )


def test_auth_handler_change_password_rejects_missing_token(monkeypatch) -> None:
    """Password change requires a valid bearer token."""
    mock_auth = MagicMock()
    monkeypatch.setattr("src.functions.auth.handler.auth_service", mock_auth)

    event = {
        "httpMethod": "PUT",
        "path": "/auth/password",
        "headers": {},
        "body": json.dumps({
            "current_password": "OldPassword123!",
            "new_password": "NewPassword456!",
        }),
    }
    response = auth_handler(event)

    assert response["statusCode"] == 401
    mock_auth.change_password.assert_not_called()


def test_get_invoice_response_preserves_dynamic_extracted_fields(monkeypatch) -> None:
    """Dynamic key/value fields and extracted tables survive API serialization."""
    mock_service = MagicMock()
    mock_service.get_invoice_details.return_value = InvoiceResponse(
        invoice_id="inv-dynamic",
        user_id="user-456",
        invoice_number="INV-DYNAMIC",
        vendor_name="Example Vendor",
        vendor_tax_id="GB123456789",
        issue_date="2026-01-10",
        due_date="2026-02-10",
        currency="GBP",
        subtotal=100.0,
        tax_amount=20.0,
        total_amount=120.0,
        status="PROCESSED",
        confidence_score=98.5,
        line_items=[],
        document_title="Commercial Invoice",
        key_value_pairs={
            "Purchase Order": "PO-10042",
            "Payment Terms": "Net 30",
            "Delivery Address": "12 Market Street",
        },
        tables=[{
            "name": "Shipping Summary",
            "Carrier": "Royal Mail",
            "Tracking Number": "RM-ABC-123",
        }],
        extracted_data={"custom_reference": "CR-7788"},
        s3_key="raw/user-456/inv-dynamic.pdf",
        created_at="2026-01-10T10:00:00Z",
    )
    monkeypatch.setattr("src.functions.get_invoice.handler.invoice_service", mock_service)

    token = create_access_token(user_id="user-456", email="user@example.com")
    event = {
        "httpMethod": "GET",
        "headers": {"Authorization": f"Bearer {token}"},
        "pathParameters": {"invoiceId": "inv-dynamic"},
    }
    response = get_handler(event)

    assert response["statusCode"] == 200
    body = json.loads(response["body"])
    data = body["data"]
    assert data["key_value_pairs"]["Purchase Order"] == "PO-10042"
    assert data["extracted_data"]["custom_reference"] == "CR-7788"
    assert data["tables"][0]["Carrier"] == "Royal Mail"
