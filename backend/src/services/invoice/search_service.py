"""Invoice search service supporting tokenized content search and filters."""

from src.repositories.invoice_repo import InvoiceRepository
from src.schemas.invoice import InvoiceResponse, LineItemSchema, TaxBreakdownSchema
from src.schemas.search import InvoiceSearchRequest, InvoiceSearchResponse
from src.services.storage.s3_service import S3Service


class SearchService:
    """Manages search queries across invoice line items, vendors, and content."""

    def __init__(
        self,
        invoice_repo: InvoiceRepository | None = None,
        s3_service: S3Service | None = None,
    ) -> None:
        self.invoice_repo = invoice_repo or InvoiceRepository()
        self.s3_service = s3_service or S3Service()

    def search(self, user_id: str, params: InvoiceSearchRequest) -> InvoiceSearchResponse:
        """Execute query across DynamoDB items and attach secure presigned viewing URLs."""
        invoices = self.invoice_repo.search(
            user_id=user_id,
            query_text=params.query,
            vendor=params.vendor,
            status=params.status,
            min_amount=params.min_amount,
            max_amount=params.max_amount,
            limit=params.limit,
        )

        items: list[InvoiceResponse] = []
        for inv in invoices:
            # Generate view URL for each result
            doc_url = None
            try:
                doc_url = self.s3_service.generate_presigned_download_url(inv.s3_key)
            except Exception:
                pass

            items.append(
                InvoiceResponse(
                    invoice_id=inv.invoice_id,
                    user_id=inv.user_id,
                    invoice_number=inv.invoice_number,
                    vendor_name=inv.vendor_name,
                    vendor_tax_id=inv.vendor_tax_id,
                    issue_date=inv.issue_date,
                    due_date=inv.due_date,
                    currency=inv.currency,
                    subtotal=inv.subtotal,
                    tax_amount=inv.tax_amount,
                    total_amount=inv.total_amount,
                    status=inv.status,  # type: ignore[arg-type]
                    confidence_score=inv.confidence_score,
                    line_items=[LineItemSchema(**li) for li in inv.line_items],
                    tax_breakdowns=[TaxBreakdownSchema(**tb) for tb in inv.tax_breakdowns],
                    document_title=inv.document_title,
                    key_value_pairs=inv.key_value_pairs,
                    tables=inv.tables,
                    extracted_data=inv.extracted_data,
                    raw_summary=inv.raw_summary,
                    s3_key=inv.s3_key,
                    document_url=doc_url,
                    error_message=inv.error_message,
                    review_status=inv.review_status,
                    reviewed_by=inv.reviewed_by,
                    reviewed_at=inv.reviewed_at,
                    corrections=inv.corrections,
                    created_at=inv.created_at,
                    updated_at=inv.updated_at,
                )
            )

        return InvoiceSearchResponse(
            query=params.query or "",
            total_matches=len(items),
            items=items,
        )
