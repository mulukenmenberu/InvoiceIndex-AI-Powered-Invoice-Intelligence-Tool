"""Invoice business logic orchestrator coordinating S3, Bedrock, and DynamoDB."""

import os
import uuid
from datetime import UTC, datetime

from src.core.logging import logger
from src.models.invoice import Invoice
from src.repositories.invoice_repo import InvoiceRepository
from src.repositories.user_repo import UserRepository
from src.schemas.invoice import (
    InvoiceResponse,
    InvoiceUploadResponse,
    UploadQuotaResponse,
    InvoiceReviewRequest,
    LineItemSchema,
    TaxBreakdownSchema,
)
from src.services.bedrock.bedrock_service import BedrockExtractionService
from src.services.storage.s3_service import S3Service


class InvoiceService:
    """Coordinates invoice upload, async AI extraction, and retrieval."""

    def __init__(
        self,
        s3_service: S3Service | None = None,
        invoice_repo: InvoiceRepository | None = None,
        bedrock_service: BedrockExtractionService | None = None,
        user_repo: UserRepository | None = None,
    ) -> None:
        self.s3_service = s3_service or S3Service()
        self.invoice_repo = invoice_repo or InvoiceRepository()
        self.bedrock_service = bedrock_service or BedrockExtractionService()
        self.user_repo = user_repo or UserRepository()

    def initiate_upload(
        self,
        user_id: str,
        file_name: str,
        content_type: str,
    ) -> InvoiceUploadResponse:
        """Create initial database record and generate presigned PUT URL.

        Ensures upload initiation is failure-safe: presigned URL is generated
        first, and any subsequent persistence failures clean up orphaned records.
        Validates content-type consistency and ensures signed S3 content-type matches.
        """
        # Normalize and validate content type
        normalized_content_type = content_type.strip().lower()
        if normalized_content_type == "image/jpg":
            normalized_content_type = "image/jpeg"

        allowed_content_types = {"application/pdf", "image/png", "image/jpeg"}
        if normalized_content_type not in allowed_content_types:
            allowed_types_str = ", ".join(sorted(allowed_content_types))
            raise ValueError(f"Unsupported content type '{content_type}'. Allowed: {allowed_types_str}")

        # Validate filename and extension matching
        clean_file_name = file_name.strip()
        base_name = os.path.basename(clean_file_name)
        if not base_name or ".." in clean_file_name or "/" in clean_file_name or "\\" in clean_file_name:
            raise ValueError("file_name must be a simple filename without directory paths")

        ext = os.path.splitext(clean_file_name)[1].lower()
        allowed_ext_map = {
            "application/pdf": {".pdf"},
            "image/png": {".png"},
            "image/jpeg": {".jpg", ".jpeg"},
        }
        if ext not in allowed_ext_map[normalized_content_type]:
            allowed = ", ".join(sorted(allowed_ext_map[normalized_content_type]))
            raise ValueError(f"File extension '{ext}' does not match content type '{normalized_content_type}'. Expected: {allowed}")

        quota = self.user_repo.reserve_daily_upload(user_id)
        if quota.get("allowed") is False:
            raise ValueError("Daily upload limit reached. You can upload up to 3 invoices per day.")

        invoice_id = str(uuid.uuid4())
        s3_key = f"raw/{user_id}/{invoice_id}{ext}"

        # 1. Generate presigned upload URL first:
        # If generation fails, no database record is created.
        try:
            upload_url = self.s3_service.generate_presigned_upload_url(
                s3_key=s3_key,
                content_type=normalized_content_type,
            )
        except Exception:
            self.user_repo.release_daily_upload(user_id)
            raise

        # 2. Persist initial pending invoice record
        invoice = Invoice(
            invoice_id=invoice_id,
            user_id=user_id,
            s3_key=s3_key,
            file_name=base_name,
            content_type=normalized_content_type,
            status="UPLOADED",
            quota_reserved=True,
        )
        try:
            self.invoice_repo.save(invoice)
        except Exception as e:
            logger.error(f"Failed to persist pending invoice record for {invoice_id}: {e}")
            try:
                self.invoice_repo.delete(user_id, invoice_id)
            except Exception:
                pass
            self.user_repo.release_daily_upload(user_id)
            raise

        quota = self.user_repo.get_daily_upload_quota(user_id)
        return InvoiceUploadResponse(
            invoice_id=invoice_id,
            upload_url=upload_url,
            s3_key=s3_key,
            expires_in_seconds=self.s3_service.settings.presigned_url_expiration_seconds,
            quota=UploadQuotaResponse(
                date=str(quota["date"]),
                used=int(quota["used"]),
                limit=int(quota["limit"]),
            ),
        )

    def process_s3_document(self, s3_key: str, force_reprocess: bool = False) -> Invoice:
        """Fetch raw document from S3, invoke Bedrock AI extraction, and update DynamoDB.

        Idempotency:
        If the invoice has already been successfully PROCESSED and force_reprocess is False,
        duplicate S3 notifications return the existing record without re-invoking Bedrock.

        Retry Behavior:
        If an invoice is in FAILED or UPLOADED status, processing transitions it to PROCESSING
        and retries extraction. On failure, status transitions to FAILED and error details are stored.
        """
        logger.info(f"Starting document extraction pipeline for S3 key: {s3_key}")

        # Locate corresponding database record via key-derived lookup
        invoice = self.invoice_repo.find_by_s3_key(s3_key)

        # Idempotency check: if already PROCESSED and not forced, return existing without re-extracting
        if invoice and invoice.status == "PROCESSED" and not force_reprocess:
            logger.info(
                f"Invoice {invoice.invoice_id} ({s3_key}) is already PROCESSED. "
                "Skipping duplicate extraction."
            )
            return invoice

        if not invoice:
            # If not yet registered by upload API, derive from canonical S3 key pattern raw/{user_id}/{invoice_id}.ext
            parsed = self.invoice_repo.parse_s3_key(s3_key)
            if not parsed:
                raise ValueError(f"Invalid S3 key format for invoice processing: {s3_key}")
            user_id, invoice_id = parsed
            filename = s3_key.split("/")[-1]
            ext = os.path.splitext(filename)[1].lower()
            content_type = "application/pdf" if ext == ".pdf" else "image/png" if ext == ".png" else "image/jpeg"
            invoice = Invoice(
                invoice_id=invoice_id,
                user_id=user_id,
                s3_key=s3_key,
                file_name=filename,
                content_type=content_type,
                status="PROCESSING",
            )

        # Transition status to PROCESSING and clear previous error messages
        invoice.status = "PROCESSING"
        invoice.error_message = None
        invoice.updated_at = datetime.now(UTC).isoformat()
        self.invoice_repo.save(invoice)

        try:
            # 1. Fetch file bytes from S3
            doc_bytes, content_type = self.s3_service.get_document_bytes(s3_key)

            # 2. Extract structured data via Bedrock Claude Vision
            extracted = self.bedrock_service.extract_invoice_data(
                document_bytes=doc_bytes,
                content_type=content_type or invoice.content_type,
            )

            # 3. Update invoice model to PROCESSED
            invoice.status = "PROCESSED"
            invoice.error_message = None
            invoice.document_title = extracted.document_title
            invoice.key_value_pairs = extracted.key_value_pairs
            invoice.tables = extracted.tables
            invoice.extracted_data = extracted.extracted_data
            invoice.raw_summary = extracted.raw_summary
            invoice.vendor_name = extracted.vendor_name
            invoice.vendor_tax_id = extracted.vendor_tax_id
            invoice.invoice_number = extracted.invoice_number
            invoice.issue_date = extracted.issue_date
            invoice.due_date = extracted.due_date
            invoice.currency = extracted.currency
            invoice.subtotal = extracted.subtotal
            invoice.tax_amount = extracted.tax_amount
            invoice.total_amount = extracted.total_amount
            invoice.confidence_score = extracted.confidence_score
            invoice.line_items = [li.model_dump() for li in extracted.line_items]
            invoice.tax_breakdowns = [tb.model_dump() for tb in extracted.tax_breakdowns]
            invoice.updated_at = datetime.now(UTC).isoformat()

            self.invoice_repo.save(invoice)
            logger.info(f"Successfully processed invoice {invoice.invoice_id}")
            return invoice
        except Exception as e:
            sanitized_err = str(e)[:300]
            logger.error(f"Failed to process document {s3_key}: {sanitized_err}")
            invoice.status = "FAILED"
            invoice.error_message = sanitized_err
            invoice.updated_at = datetime.now(UTC).isoformat()
            if invoice.quota_reserved:
                invoice.quota_reserved = False
                self.user_repo.release_daily_upload(invoice.user_id)
            self.invoice_repo.save(invoice)
            raise

    def cancel_upload(self, user_id: str, invoice_id: str) -> bool:
        """Release quota and delete an invoice that was never uploaded successfully."""
        invoice = self.invoice_repo.get_by_id(user_id, invoice_id)
        if not invoice:
            return False
        if invoice.quota_reserved:
            invoice.quota_reserved = False
            self.user_repo.release_daily_upload(user_id)
        self.invoice_repo.delete(user_id, invoice_id)
        try:
            self.s3_service.delete_document(invoice.s3_key)
        except Exception:
            logger.warning("Could not delete cancelled pending S3 object")
        return True

    def review_invoice(
        self,
        user_id: str,
        invoice_id: str,
        reviewer_id: str,
        request: InvoiceReviewRequest,
    ) -> InvoiceResponse | None:
        """Persist a human review and optional correction values for an invoice."""
        invoice = self.invoice_repo.get_by_id(user_id, invoice_id)
        if not invoice:
            return None

        if request.invoice_number is not None:
            invoice.invoice_number = request.invoice_number
        if request.vendor_name is not None:
            invoice.vendor_name = request.vendor_name
        if request.vendor_tax_id is not None:
            invoice.vendor_tax_id = request.vendor_tax_id
        if request.issue_date is not None:
            invoice.issue_date = request.issue_date
        if request.due_date is not None:
            invoice.due_date = request.due_date
        if request.currency is not None:
            invoice.currency = request.currency
        if request.subtotal is not None:
            invoice.subtotal = request.subtotal
        if request.tax_amount is not None:
            invoice.tax_amount = request.tax_amount
        if request.total_amount is not None:
            invoice.total_amount = request.total_amount
        if request.key_value_pairs is not None:
            invoice.key_value_pairs = request.key_value_pairs
        if request.line_items is not None:
            invoice.line_items = [item.model_dump() for item in request.line_items]

        now = datetime.now(UTC).isoformat()
        invoice.review_status = request.review_status
        invoice.reviewed_by = reviewer_id
        invoice.reviewed_at = now
        invoice.corrections = request.corrections
        invoice.updated_at = now
        invoice.search_tokens = invoice.generate_search_tokens()
        self.invoice_repo.save(invoice)
        return self.get_invoice_details(user_id, invoice_id)

    def get_invoice_details(self, user_id: str, invoice_id: str) -> InvoiceResponse | None:
        """Fetch invoice and append a time-limited presigned GET URL for viewing."""
        invoice = self.invoice_repo.get_by_id(user_id, invoice_id)
        if not invoice:
            return None

        # Generate download URL for frontend viewer
        doc_url = None
        try:
            doc_url = self.s3_service.generate_presigned_download_url(invoice.s3_key)
        except Exception as e:
            logger.warning(f"Could not generate presigned download URL for {invoice.s3_key}: {e}")

        return InvoiceResponse(
            invoice_id=invoice.invoice_id,
            user_id=invoice.user_id,
            invoice_number=invoice.invoice_number,
            vendor_name=invoice.vendor_name,
            vendor_tax_id=invoice.vendor_tax_id,
            issue_date=invoice.issue_date,
            due_date=invoice.due_date,
            currency=invoice.currency,
            subtotal=invoice.subtotal,
            tax_amount=invoice.tax_amount,
            total_amount=invoice.total_amount,
            status=invoice.status,  # type: ignore[arg-type]
            confidence_score=invoice.confidence_score,
            line_items=[LineItemSchema(**item) for item in invoice.line_items],
            tax_breakdowns=[TaxBreakdownSchema(**item) for item in invoice.tax_breakdowns],
            document_title=invoice.document_title,
            key_value_pairs=invoice.key_value_pairs,
            tables=invoice.tables,
            extracted_data=invoice.extracted_data,
            raw_summary=invoice.raw_summary,
            s3_key=invoice.s3_key,
            document_url=doc_url,
            error_message=invoice.error_message,
            review_status=invoice.review_status,
            reviewed_by=invoice.reviewed_by,
            reviewed_at=invoice.reviewed_at,
            corrections=invoice.corrections,
            created_at=invoice.created_at,
            updated_at=invoice.updated_at,
        )

    def delete_invoice(self, user_id: str, invoice_id: str) -> bool:
        """Delete invoice record from DynamoDB and remove original file from S3."""
        invoice = self.invoice_repo.get_by_id(user_id, invoice_id)
        if not invoice:
            return False

        # 1. Delete from S3
        try:
            self.s3_service.delete_document(invoice.s3_key)
        except Exception as e:
            logger.warning(f"Error removing S3 document {invoice.s3_key}: {e}")

        # 2. Delete from DynamoDB
        self.invoice_repo.delete(user_id, invoice_id)
        return True
