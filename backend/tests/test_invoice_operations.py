"""Tests for invoice operations: authentication, user scoping, failure-safety, and key-derived lookups."""

from unittest.mock import MagicMock

import pytest

from src.models.invoice import Invoice
from src.repositories.invoice_repo import InvoiceRepository
from src.schemas.search import InvoiceSearchRequest
from src.services.invoice.invoice_service import InvoiceService
from src.services.invoice.search_service import SearchService


def test_upload_initiation_failure_safety_url_generation_fails() -> None:
    """If presigned URL generation fails, no pending database record should be created."""
    mock_s3 = MagicMock()
    mock_s3.generate_presigned_upload_url.side_effect = Exception("S3 Service Unavailable")
    mock_repo = MagicMock()
    mock_user_repo = MagicMock()
    mock_user_repo.reserve_daily_upload.return_value = {"date": "2026-12-21", "used": 1, "limit": 3, "allowed": True}

    service = InvoiceService(s3_service=mock_s3, invoice_repo=mock_repo, user_repo=mock_user_repo)

    with pytest.raises(Exception, match="S3 Service Unavailable"):
        service.initiate_upload(
            user_id="user-100",
            file_name="invoice.pdf",
            content_type="application/pdf",
        )

    # invoice_repo.save must NEVER be called
    mock_repo.save.assert_not_called()


def test_upload_initiation_failure_safety_db_save_fails() -> None:
    """If database save fails, any partial or orphaned record should be cleaned up."""
    mock_s3 = MagicMock()
    mock_s3.generate_presigned_upload_url.return_value = "https://s3.amazonaws.com/test/raw/user-100/inv.pdf"
    mock_repo = MagicMock()
    mock_repo.save.side_effect = Exception("DynamoDB write error")
    mock_user_repo = MagicMock()
    mock_user_repo.reserve_daily_upload.return_value = {"date": "2026-12-21", "used": 1, "limit": 3, "allowed": True}

    service = InvoiceService(s3_service=mock_s3, invoice_repo=mock_repo, user_repo=mock_user_repo)

    with pytest.raises(Exception, match="DynamoDB write error"):
        service.initiate_upload(
            user_id="user-100",
            file_name="invoice.pdf",
            content_type="application/pdf",
        )

    # Cleanup must be triggered
    mock_repo.delete.assert_called_once()
    assert mock_repo.delete.call_args[0][0] == "user-100"


def test_upload_initiation_signed_content_type_matches_request() -> None:
    """Ensure that the signed S3 content type matches the request, and is normalized."""
    mock_s3 = MagicMock()
    mock_s3.generate_presigned_upload_url.return_value = "https://s3.amazonaws.com/test/raw/user-100/inv.jpg"
    mock_repo = MagicMock()
    mock_user_repo = MagicMock()
    mock_user_repo.reserve_daily_upload.return_value = {"date": "2026-12-21", "used": 1, "limit": 3, "allowed": True}
    mock_user_repo.get_daily_upload_quota.return_value = {"date": "2026-12-21", "used": 1, "limit": 3}

    service = InvoiceService(s3_service=mock_s3, invoice_repo=mock_repo, user_repo=mock_user_repo)

    # Request with image/jpg should be normalized to image/jpeg in S3 signing and in DB
    result = service.initiate_upload(
        user_id="user-100",
        file_name="receipt.jpg",
        content_type="image/jpg",
    )

    assert result.upload_url is not None
    # Verify S3 presigned URL was generated with image/jpeg
    mock_s3.generate_presigned_upload_url.assert_called_once()
    _, kwargs = mock_s3.generate_presigned_upload_url.call_args
    assert kwargs["content_type"] == "image/jpeg"

    # Verify saved invoice entity has image/jpeg
    mock_repo.save.assert_called_once()
    saved_invoice: Invoice = mock_repo.save.call_args[0][0]
    assert saved_invoice.content_type == "image/jpeg"
    assert saved_invoice.user_id == "user-100"
    assert saved_invoice.s3_key.startswith("raw/user-100/")
    assert saved_invoice.s3_key.endswith(".jpg")


def test_upload_initiation_rejects_extension_mismatch() -> None:
    """Service should reject requests where file extension doesn't match content type."""
    mock_s3 = MagicMock()
    mock_repo = MagicMock()
    service = InvoiceService(s3_service=mock_s3, invoice_repo=mock_repo)

    with pytest.raises(ValueError, match="does not match content type"):
        service.initiate_upload(
            user_id="user-100",
            file_name="receipt.pdf",
            content_type="image/png",
        )


def test_upload_initiation_rejects_invalid_filename() -> None:
    """Service should reject filenames with path traversal."""
    mock_s3 = MagicMock()
    mock_repo = MagicMock()
    service = InvoiceService(s3_service=mock_s3, invoice_repo=mock_repo)

    with pytest.raises(ValueError, match="without directory paths"):
        service.initiate_upload(
            user_id="user-100",
            file_name="../secrets.pdf",
            content_type="application/pdf",
        )


def test_key_derived_lookup_parse_s3_key() -> None:
    """Verify parse_s3_key extracts user_id and invoice_id from canonical S3 keys."""
    # Standard PDF key
    key1 = "raw/usr-42/inv-999.pdf"
    parsed1 = InvoiceRepository.parse_s3_key(key1)
    assert parsed1 == ("usr-42", "inv-999")

    # Image key
    key2 = "raw/usr-uuid-1234/receipt-photo.jpeg"
    parsed2 = InvoiceRepository.parse_s3_key(key2)
    assert parsed2 == ("usr-uuid-1234", "receipt-photo")

    # Non-canonical keys should return None
    assert InvoiceRepository.parse_s3_key("processed/usr/inv.pdf") is None
    assert InvoiceRepository.parse_s3_key("arbitrary-key.pdf") is None
    assert InvoiceRepository.parse_s3_key("") is None


def test_find_by_s3_key_uses_point_lookup_not_table_scan() -> None:
    """find_by_s3_key should derive primary key and perform get_by_id (point lookup), NOT table.scan."""
    mock_resource = MagicMock()
    mock_table = MagicMock()
    mock_resource.Table.return_value = mock_table

    repo = InvoiceRepository(dynamodb_resource=mock_resource, table_name="test-invoices")

    # Mock get_item response
    mock_table.get_item.return_value = {
        "Item": {
            "invoice_id": "inv-999",
            "user_id": "usr-42",
            "s3_key": "raw/usr-42/inv-999.pdf",
            "file_name": "inv-999.pdf",
            "content_type": "application/pdf",
            "status": "UPLOADED",
            "pk": "USER#usr-42",
            "sk": "INVOICE#inv-999",
        }
    }

    result = repo.find_by_s3_key("raw/usr-42/inv-999.pdf")

    # Table scan must NEVER be invoked!
    mock_table.scan.assert_not_called()

    # get_item must be called with derived pk and sk
    mock_table.get_item.assert_called_once_with(
        Key={
            "pk": "USER#usr-42",
            "sk": "INVOICE#inv-999",
        }
    )
    assert result is not None
    assert result.invoice_id == "inv-999"
    assert result.user_id == "usr-42"


def test_user_scoping_get_invoice_isolation() -> None:
    """User A cannot access User B's invoice."""
    mock_repo = MagicMock()
    # When queried with user-A, returns None (not found in user-A partition)
    mock_repo.get_by_id.side_effect = lambda user_id, inv_id: (
        Invoice(
            invoice_id=inv_id,
            user_id="user-B",
            s3_key=f"raw/user-B/{inv_id}.pdf",
            file_name="secret.pdf",
            content_type="application/pdf",
        )
        if user_id == "user-B"
        else None
    )

    service = InvoiceService(invoice_repo=mock_repo)

    # User A attempting to get User B's invoice
    result = service.get_invoice_details(user_id="user-A", invoice_id="inv-secret")
    assert result is None
    mock_repo.get_by_id.assert_called_with("user-A", "inv-secret")


def test_user_scoping_delete_invoice_isolation() -> None:
    """User A cannot delete User B's invoice."""
    mock_repo = MagicMock()
    mock_repo.get_by_id.side_effect = lambda user_id, inv_id: (
        Invoice(
            invoice_id=inv_id,
            user_id="user-B",
            s3_key=f"raw/user-B/{inv_id}.pdf",
            file_name="secret.pdf",
            content_type="application/pdf",
        )
        if user_id == "user-B"
        else None
    )
    mock_s3 = MagicMock()

    service = InvoiceService(s3_service=mock_s3, invoice_repo=mock_repo)

    # User A tries to delete User B's invoice
    deleted = service.delete_invoice(user_id="user-A", invoice_id="inv-secret")
    assert deleted is False
    # S3 and DB delete should NOT be called
    mock_s3.delete_document.assert_not_called()
    mock_repo.delete.assert_not_called()


def test_user_scoping_search_isolation() -> None:
    """Search queries are strictly partitioned to the authenticated user."""
    mock_repo = MagicMock()
    mock_repo.search.return_value = []
    mock_s3 = MagicMock()

    search_svc = SearchService(invoice_repo=mock_repo, s3_service=mock_s3)

    search_svc.search(user_id="user-A", params=InvoiceSearchRequest(query="Dell"))
    mock_repo.search.assert_called_once()
    assert mock_repo.search.call_args[1]["user_id"] == "user-A"


def test_dynamodb_search_pagination_multiple_pages() -> None:
    """Confirm search strategy paginates across multiple DynamoDB response pages."""
    mock_resource = MagicMock()
    mock_table = MagicMock()
    mock_resource.Table.return_value = mock_table

    repo = InvoiceRepository(dynamodb_resource=mock_resource, table_name="test-invoices")

    # Page 1 contains 2 non-matching invoices, with LastEvaluatedKey
    page1_items = [
        Invoice(
            invoice_id="inv-p1-1",
            user_id="user-paginated",
            s3_key="raw/user-paginated/inv-p1-1.pdf",
            file_name="page1_1.pdf",
            content_type="application/pdf",
            vendor_name="Acme Supplies",
            total_amount=50.0,
        ).to_dynamodb_item(),
        Invoice(
            invoice_id="inv-p1-2",
            user_id="user-paginated",
            s3_key="raw/user-paginated/inv-p1-2.pdf",
            file_name="page1_2.pdf",
            content_type="application/pdf",
            vendor_name="Beta Logistics",
            total_amount=80.0,
        ).to_dynamodb_item(),
    ]

    # Page 2 contains matching invoice (matching vendor "Dell"), no LastEvaluatedKey
    page2_items = [
        Invoice(
            invoice_id="inv-p2-match",
            user_id="user-paginated",
            s3_key="raw/user-paginated/inv-p2-match.pdf",
            file_name="dell_servers.pdf",
            content_type="application/pdf",
            vendor_name="Dell Technologies",
            total_amount=1200.0,
        ).to_dynamodb_item()
    ]

    mock_table.query.side_effect = [
        {"Items": page1_items, "LastEvaluatedKey": {"pk": "USER#user-paginated", "sk": "INVOICE#inv-p1-2"}},
        {"Items": page2_items},
    ]

    # Execute search for vendor="Dell"
    results = repo.search(user_id="user-paginated", vendor="Dell", limit=10)

    # Must query across pages
    assert mock_table.query.call_count == 2
    assert len(results) == 1
    assert results[0].invoice_id == "inv-p2-match"
    assert results[0].vendor_name == "Dell Technologies"


def test_dynamodb_search_with_status_filter() -> None:
    """Verify search properly filters by invoice status."""
    mock_resource = MagicMock()
    mock_table = MagicMock()
    mock_resource.Table.return_value = mock_table

    repo = InvoiceRepository(dynamodb_resource=mock_resource, table_name="test-invoices")

    items = [
        Invoice(
            invoice_id="inv-1",
            user_id="u-1",
            s3_key="raw/u-1/inv-1.pdf",
            file_name="f1.pdf",
            content_type="application/pdf",
            status="PROCESSED",
        ).to_dynamodb_item(),
        Invoice(
            invoice_id="inv-2",
            user_id="u-1",
            s3_key="raw/u-1/inv-2.pdf",
            file_name="f2.pdf",
            content_type="application/pdf",
            status="FAILED",
        ).to_dynamodb_item(),
    ]
    mock_table.query.return_value = {"Items": items}

    # Filter for PROCESSED only
    res_processed = repo.search(user_id="u-1", status="PROCESSED")
    assert len(res_processed) == 1
    assert res_processed[0].invoice_id == "inv-1"

    # Filter for FAILED only
    mock_table.query.return_value = {"Items": items}
    res_failed = repo.search(user_id="u-1", status="FAILED")
    assert len(res_failed) == 1
    assert res_failed[0].invoice_id == "inv-2"


def test_dynamodb_list_by_user_pagination() -> None:
    """Confirm list_by_user paginates across DynamoDB response batches."""
    mock_resource = MagicMock()
    mock_table = MagicMock()
    mock_resource.Table.return_value = mock_table

    repo = InvoiceRepository(dynamodb_resource=mock_resource, table_name="test-invoices")

    item1 = Invoice(invoice_id="inv-1", user_id="u-1", s3_key="k1", file_name="f1", content_type="pdf").to_dynamodb_item()
    item2 = Invoice(invoice_id="inv-2", user_id="u-1", s3_key="k2", file_name="f2", content_type="pdf").to_dynamodb_item()

    mock_table.query.side_effect = [
        {"Items": [item1], "LastEvaluatedKey": {"pk": "USER#u-1", "sk": "INVOICE#inv-1"}},
        {"Items": [item2]},
    ]

    results = repo.list_by_user(user_id="u-1", limit=10)
    assert len(results) == 2
    assert mock_table.query.call_count == 2


def test_s3_processing_idempotency_processed_invoice() -> None:
    """When an invoice is already PROCESSED, duplicate S3 notifications must be idempotent."""
    mock_s3 = MagicMock()
    mock_repo = MagicMock()
    mock_bedrock = MagicMock()

    processed_invoice = Invoice(
        invoice_id="inv-already-done",
        user_id="user-dup",
        s3_key="raw/user-dup/inv-already-done.pdf",
        file_name="inv-already-done.pdf",
        content_type="application/pdf",
        status="PROCESSED",
        vendor_name="Existing Vendor",
    )
    mock_repo.find_by_s3_key.return_value = processed_invoice

    service = InvoiceService(s3_service=mock_s3, invoice_repo=mock_repo, bedrock_service=mock_bedrock)

    # Process duplicate event
    result = service.process_s3_document("raw/user-dup/inv-already-done.pdf")

    assert result.invoice_id == "inv-already-done"
    assert result.status == "PROCESSED"
    # Bedrock must NOT be called for duplicate event
    mock_bedrock.extract_invoice_data.assert_not_called()
    mock_s3.get_document_bytes.assert_not_called()


def test_s3_processing_retry_failed_invoice() -> None:
    """When an invoice was previously FAILED, retry triggers re-extraction and transitions to PROCESSED."""
    mock_s3 = MagicMock()
    mock_s3.get_document_bytes.return_value = (b"%PDF-1.4 mock content", "application/pdf")
    mock_repo = MagicMock()
    mock_bedrock = MagicMock()

    failed_invoice = Invoice(
        invoice_id="inv-retry-1",
        user_id="user-retry",
        s3_key="raw/user-retry/inv-retry-1.pdf",
        file_name="inv-retry-1.pdf",
        content_type="application/pdf",
        status="FAILED",
        error_message="Previous timeout",
    )
    mock_repo.find_by_s3_key.return_value = failed_invoice

    from src.schemas.invoice import InvoiceExtractionResult
    mock_bedrock.extract_invoice_data.return_value = InvoiceExtractionResult(
        vendor_name="Recovered Vendor",
        invoice_number="INV-REC-1",
        issue_date="2024-09-01",
        total_amount=300.0,
    )

    service = InvoiceService(s3_service=mock_s3, invoice_repo=mock_repo, bedrock_service=mock_bedrock)

    result = service.process_s3_document("raw/user-retry/inv-retry-1.pdf")

    assert result.status == "PROCESSED"
    assert result.vendor_name == "Recovered Vendor"
    assert result.error_message is None
    mock_bedrock.extract_invoice_data.assert_called_once()


def test_s3_processing_failure_status_transition() -> None:
    """When processing encounters an error, invoice status transitions to FAILED and records error."""
    mock_s3 = MagicMock()
    mock_s3.get_document_bytes.side_effect = Exception("S3 bucket access denied")
    mock_repo = MagicMock()
    mock_bedrock = MagicMock()

    uploaded_invoice = Invoice(
        invoice_id="inv-fail-1",
        user_id="user-fail",
        s3_key="raw/user-fail/inv-fail-1.pdf",
        file_name="inv-fail-1.pdf",
        content_type="application/pdf",
        status="UPLOADED",
    )
    mock_repo.find_by_s3_key.return_value = uploaded_invoice

    service = InvoiceService(s3_service=mock_s3, invoice_repo=mock_repo, bedrock_service=mock_bedrock)

    with pytest.raises(Exception, match="S3 bucket access denied"):
        service.process_s3_document("raw/user-fail/inv-fail-1.pdf")

    # Verify status was updated to FAILED and saved
    saved_invoice = mock_repo.save.call_args[0][0]
    assert saved_invoice.status == "FAILED"
    assert "S3 bucket access denied" in saved_invoice.error_message


def test_bedrock_input_document_size_limit() -> None:
    """Documents exceeding Bedrock's 4.5 MB limit must be rejected with ValueError."""
    from src.services.bedrock.bedrock_service import BedrockExtractionService

    mock_client = MagicMock()
    service = BedrockExtractionService(bedrock_client=mock_client)

    too_large_bytes = b"0" * (4_500_001)

    with pytest.raises(ValueError, match="exceeds the maximum allowed limit"):
        service.extract_invoice_data(
            document_bytes=too_large_bytes,
            content_type="application/pdf",
        )
    mock_client.invoke_model.assert_not_called()


def test_bedrock_input_empty_document() -> None:
    """Empty document bytes must be rejected with ValueError."""
    from src.services.bedrock.bedrock_service import BedrockExtractionService

    mock_client = MagicMock()
    service = BedrockExtractionService(bedrock_client=mock_client)

    with pytest.raises(ValueError, match="Document is empty"):
        service.extract_invoice_data(
            document_bytes=b"",
            content_type="application/pdf",
        )


def test_bedrock_input_unsupported_content_type() -> None:
    """Non-PDF and non-image content types must be rejected."""
    from src.services.bedrock.bedrock_service import BedrockExtractionService

    mock_client = MagicMock()
    service = BedrockExtractionService(bedrock_client=mock_client)

    with pytest.raises(ValueError, match="Unsupported content type"):
        service.extract_invoice_data(
            document_bytes=b"dummy content",
            content_type="text/plain",
        )


def test_bedrock_model_support_check() -> None:
    """Verify BedrockExtractionService.is_model_supported for Anthropic Claude vision models."""
    from src.services.bedrock.bedrock_service import BedrockExtractionService

    # Supported Claude 3 / 3.5 / 3.7 vision models
    assert BedrockExtractionService.is_model_supported("anthropic.claude-3-5-sonnet-20241022-v2:0") is True
    assert BedrockExtractionService.is_model_supported("anthropic.claude-3-haiku-20240307-v1:0") is True
    assert BedrockExtractionService.is_model_supported("us.anthropic.claude-3-5-sonnet-20241022-v2:0") is True

    # Non-vision or incompatible models
    assert BedrockExtractionService.is_model_supported("amazon.titan-text-express-v1") is False
    assert BedrockExtractionService.is_model_supported("meta.llama3-8b-instruct-v1:0") is False


def test_bedrock_output_markdown_fence_and_fallback_parsing() -> None:
    """Verify Bedrock output wrapped in markdown code fences is cleanly extracted."""
    from src.services.bedrock.bedrock_service import BedrockExtractionService

    mock_client = MagicMock()
    service = BedrockExtractionService(bedrock_client=mock_client)

    markdown_response = """
Here is the extracted invoice data:
```json
{
  "document_title": "Tax Invoice",
  "vendor_name": "Cloud Infra LLC",
  "invoice_number": "INV-777",
  "issue_date": "2024-10-15",
  "total_amount": 450.0,
  "currency": "USD"
}
```
"""
    result = service._parse_model_output(markdown_response)
    assert result.document_title == "Tax Invoice"
    assert result.vendor_name == "Cloud Infra LLC"
    assert result.invoice_number == "INV-777"
    assert result.total_amount == 450.0


def test_bedrock_output_truncated_json_repair() -> None:
    """Verify that lightly truncated JSON with unbalanced braces is repaired."""
    from src.services.bedrock.bedrock_service import BedrockExtractionService

    mock_client = MagicMock()
    service = BedrockExtractionService(bedrock_client=mock_client)

    # Truncated JSON missing trailing braces
    truncated_response = """
{
  "document_title": "Proforma Invoice",
  "vendor_name": "Apex Hosting",
  "total_amount": 99.0
"""
    result = service._parse_model_output(truncated_response)
    assert result.vendor_name == "Apex Hosting"
    assert result.total_amount == 99.0


def test_bedrock_output_unparseable_raises_clean_error_no_leaks() -> None:
    """Completely unparseable output raises ValueError without leaking text into message."""
    from src.services.bedrock.bedrock_service import BedrockExtractionService

    mock_client = MagicMock()
    service = BedrockExtractionService(bedrock_client=mock_client)

    garbage = "I am sorry, but I cannot extract data from this file."
    with pytest.raises(ValueError) as excinfo:
        service._parse_model_output(garbage)

    assert "Malformed or truncated JSON response" in str(excinfo.value)
    # Ensure sensitive raw text was not dumped into the exception message
    assert "I am sorry" not in str(excinfo.value)


def test_bedrock_service_throttling_error_handling() -> None:
    """Bedrock ThrottlingException should be mapped to a clear throttling message."""
    from botocore.exceptions import ClientError

    from src.services.bedrock.bedrock_service import BedrockExtractionService

    mock_client = MagicMock()
    mock_client.invoke_model.side_effect = ClientError(
        {"Error": {"Code": "ThrottlingException", "Message": "Rate exceeded"}},
        "InvokeModel",
    )

    service = BedrockExtractionService(bedrock_client=mock_client)

    with pytest.raises(ValueError, match="Bedrock service throttling"):
        service.extract_invoice_data(
            document_bytes=b"%PDF-1.4 test",
            content_type="application/pdf",
        )


def test_bedrock_service_access_denied_error_handling() -> None:
    """Bedrock AccessDeniedException should be mapped to PermissionError."""
    from botocore.exceptions import ClientError

    from src.services.bedrock.bedrock_service import BedrockExtractionService

    mock_client = MagicMock()
    mock_client.invoke_model.side_effect = ClientError(
        {"Error": {"Code": "AccessDeniedException", "Message": "Model not enabled"}},
        "InvokeModel",
    )

    service = BedrockExtractionService(bedrock_client=mock_client)

    with pytest.raises(PermissionError, match="Bedrock access denied"):
        service.extract_invoice_data(
            document_bytes=b"%PDF-1.4 test",
            content_type="application/pdf",
        )


def test_api_handlers_do_not_leak_internal_errors(monkeypatch) -> None:
    """Verify that unhandled exceptions return a clean generic 500 error, not raw stack traces."""
    import json

    from src.functions.search_invoices.handler import handler as search_handler
    from src.functions.upload_invoice.handler import handler as upload_handler
    from src.utils.security import create_access_token

    token = create_access_token(user_id="user-err-test", email="user@err.com")

    # 1. Upload handler internal error
    mock_upload_svc = MagicMock()
    mock_upload_svc.initiate_upload.side_effect = RuntimeError("FATAL DATABASE CONNECTION ERROR WITH INTERNAL HOST")
    monkeypatch.setattr("src.functions.upload_invoice.handler.invoice_service", mock_upload_svc)

    event_upload = {
        "httpMethod": "POST",
        "headers": {"Authorization": f"Bearer {token}"},
        "body": json.dumps({"file_name": "invoice.pdf", "content_type": "application/pdf"}),
    }
    resp_upload = upload_handler(event_upload)
    assert resp_upload["statusCode"] == 500
    body_upload = json.loads(resp_upload["body"])
    assert "FATAL DATABASE" not in body_upload["error"]["message"]
    assert "internal server error" in body_upload["error"]["message"]

    # 2. Search handler internal error
    mock_search_svc = MagicMock()
    mock_search_svc.search.side_effect = RuntimeError("SECRET DATABASE EXCEPTION")
    monkeypatch.setattr("src.functions.search_invoices.handler.search_service", mock_search_svc)

    event_search = {
        "httpMethod": "GET",
        "headers": {"Authorization": f"Bearer {token}"},
    }
    resp_search = search_handler(event_search)
    assert resp_search["statusCode"] == 500
    body_search = json.loads(resp_search["body"])
    assert "SECRET DATABASE" not in body_search["error"]["message"]
    assert "Failed to execute invoice search" in body_search["error"]["message"]



def test_daily_upload_quota_rejects_fourth_upload() -> None:
    """A fourth upload in the same UTC day is rejected before S3 or DynamoDB writes."""
    mock_s3 = MagicMock()
    mock_repo = MagicMock()
    mock_user_repo = MagicMock()
    mock_user_repo.reserve_daily_upload.return_value = {
        "date": "2026-12-21",
        "used": 3,
        "limit": 3,
        "allowed": False,
    }

    service = InvoiceService(s3_service=mock_s3, invoice_repo=mock_repo, user_repo=mock_user_repo)

    with pytest.raises(ValueError, match="Daily upload limit reached"):
        service.initiate_upload(
            user_id="user-limited",
            file_name="fourth.pdf",
            content_type="application/pdf",
        )

    mock_s3.generate_presigned_upload_url.assert_not_called()
    mock_repo.save.assert_not_called()


def test_daily_upload_quota_releases_failed_processing() -> None:
    """A failed Bedrock extraction releases the user's reserved upload slot."""
    mock_s3 = MagicMock()
    mock_s3.get_document_bytes.side_effect = Exception("Unable to read document")
    mock_invoice_repo = MagicMock()
    invoice = Invoice(
        invoice_id="inv-failed",
        user_id="user-100",
        s3_key="raw/user-100/inv-failed.pdf",
        file_name="inv-failed.pdf",
        content_type="application/pdf",
        status="UPLOADED",
        quota_reserved=True,
    )
    mock_invoice_repo.find_by_s3_key.return_value = invoice
    mock_invoice_repo.save.return_value = None
    mock_user_repo = MagicMock()

    service = InvoiceService(
        s3_service=mock_s3,
        invoice_repo=mock_invoice_repo,
        bedrock_service=MagicMock(),
        user_repo=mock_user_repo,
    )

    with pytest.raises(Exception):
        service.process_s3_document("raw/user-100/inv-failed.pdf")

    mock_user_repo.release_daily_upload.assert_called_once_with("user-100")
    assert invoice.quota_reserved is False


def test_invoice_review_persists_status_and_corrections() -> None:
    """Human review updates normalized fields and review metadata in DynamoDB."""
    mock_invoice_repo = MagicMock()
    invoice = Invoice(
        invoice_id="inv-review",
        user_id="user-review",
        s3_key="raw/user-review/inv-review.pdf",
        file_name="invoice.pdf",
        content_type="application/pdf",
        status="PROCESSED",
        invoice_number="INV-OLD",
        vendor_name="Old Vendor",
        subtotal=100.0,
        tax_amount=20.0,
        total_amount=120.0,
    )
    mock_invoice_repo.get_by_id.return_value = invoice

    mock_s3 = MagicMock()
    mock_s3.generate_presigned_download_url.return_value = "https://example.com/preview"
    service = InvoiceService(
        s3_service=mock_s3,
        invoice_repo=mock_invoice_repo,
        bedrock_service=MagicMock(),
        user_repo=MagicMock(),
    )

    from src.schemas.invoice import InvoiceReviewRequest

    updated = service.review_invoice(
        user_id="user-review",
        invoice_id="inv-review",
        reviewer_id="user-review",
        request=InvoiceReviewRequest(
            review_status="reviewed",
            invoice_number="INV-CORRECTED",
            vendor_name="Correct Vendor",
            subtotal=110.0,
            tax_amount=22.0,
            total_amount=132.0,
            corrections={"total_amount": "Corrected by reviewer"},
        ),
    )

    assert updated is not None
    assert updated.invoice_number == "INV-CORRECTED"
    assert updated.vendor_name == "Correct Vendor"
    assert updated.total_amount == 132.0
    assert updated.review_status == "reviewed"
    assert updated.reviewed_by == "user-review"
    assert updated.reviewed_at
    mock_invoice_repo.save.assert_called()
