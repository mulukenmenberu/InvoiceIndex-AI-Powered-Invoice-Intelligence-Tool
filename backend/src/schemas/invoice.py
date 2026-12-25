"""Invoice and extraction Pydantic schemas."""

import os
from typing import Any, Literal

from pydantic import BaseModel, Field, field_validator, model_validator

# Supported media types and their valid file extensions
ALLOWED_EXTENSIONS_BY_CONTENT_TYPE: dict[str, set[str]] = {
    "application/pdf": {".pdf"},
    "image/png": {".png"},
    "image/jpeg": {".jpg", ".jpeg"},
}
ALL_ALLOWED_EXTENSIONS: set[str] = {
    ext for exts in ALLOWED_EXTENSIONS_BY_CONTENT_TYPE.values() for ext in exts
}


class LineItemSchema(BaseModel):
    """Invoice line item data model."""

    description: str = Field(description="Description of the item or service")
    quantity: float = Field(default=1.0, ge=0)
    unit_price: float = Field(default=0.0, ge=0)
    amount: float = Field(default=0.0, ge=0)
    sku: str | None = None


class TaxBreakdownSchema(BaseModel):
    """Tax breakdown item."""

    tax_type: str = Field(default="VAT", description="VAT, GST, Sales Tax, Reverse Charge")
    rate_percentage: float = Field(default=0.0, ge=0)
    amount: float = Field(default=0.0, ge=0)


class InvoiceExtractionResult(BaseModel):
    """Structured extraction output produced by Amazon Bedrock.

    Contains dynamic key-value pairs, flexible tables, and arbitrary extracted JSON
    to support invoices and receipts from any country or company format.
    """

    document_title: str | None = Field(default=None, description="Inferred document type, title or heading")
    key_value_pairs: dict[str, Any] = Field(
        default_factory=dict,
        description="Extracted key-value pairs (e.g. all detected labels/headings and their values)",
    )
    tables: list[dict[str, Any]] = Field(
        default_factory=list,
        description="Tabular line items or fee structures with arbitrary column headers",
    )
    extracted_data: dict[str, Any] = Field(
        default_factory=dict,
        description="Complete raw JSON structure extracted from the document",
    )
    raw_summary: str | None = None

    # Normalized helper fields (populated when detected)
    vendor_name: str = "Unknown Vendor"
    vendor_tax_id: str | None = None
    invoice_number: str = "UNKNOWN"
    issue_date: str = ""
    due_date: str | None = None
    currency: str = "USD"
    subtotal: float = 0.0
    tax_amount: float = 0.0
    total_amount: float = 0.0
    line_items: list[LineItemSchema] = Field(default_factory=list)
    tax_breakdowns: list[TaxBreakdownSchema] = Field(default_factory=list)
    confidence_score: float = Field(default=0.0, ge=0.0, le=100.0)


class InvoiceUploadRequest(BaseModel):
    """Request payload to initiate a direct S3 document upload with strict constraints."""

    file_name: str = Field(min_length=1, max_length=255, description="Filename including extension")
    content_type: str = Field(
        pattern=r"^(application/pdf|image/png|image/jpeg|image/jpg)$",
        description="Allowed formats: PDF, PNG, JPG/JPEG",
    )

    @field_validator("file_name")
    @classmethod
    def validate_file_name(cls, v: str) -> str:
        clean = v.strip()
        if not clean:
            raise ValueError("file_name cannot be empty or whitespace only")

        # Prevent directory traversal attacks
        base = os.path.basename(clean)
        if base != clean or ".." in clean or "/" in clean or "\\" in clean:
            raise ValueError("file_name must be a simple filename without path components or directory traversal")

        ext = os.path.splitext(clean)[1].lower()
        if not ext:
            raise ValueError("file_name must have a valid extension (.pdf, .png, .jpg, .jpeg)")

        if ext not in ALL_ALLOWED_EXTENSIONS:
            allowed = ", ".join(sorted(ALL_ALLOWED_EXTENSIONS))
            raise ValueError(f"File extension '{ext}' is not supported. Allowed: {allowed}")

        return clean

    @field_validator("content_type")
    @classmethod
    def normalize_content_type(cls, v: str) -> str:
        norm = v.strip().lower()
        if norm == "image/jpg":
            return "image/jpeg"
        return norm

    @model_validator(mode="after")
    def validate_extension_matches_content_type(self) -> "InvoiceUploadRequest":
        ext = os.path.splitext(self.file_name)[1].lower()
        allowed_exts = ALLOWED_EXTENSIONS_BY_CONTENT_TYPE.get(self.content_type, set())

        if ext not in allowed_exts:
            allowed_str = ", ".join(sorted(allowed_exts))
            raise ValueError(
                f"File extension '{ext}' does not match content type '{self.content_type}'. "
                f"Expected one of: {allowed_str}"
            )

        return self


class UploadQuotaResponse(BaseModel):
    """Current UTC-daily upload quota for a user."""

    date: str
    used: int = Field(ge=0)
    limit: int = 3


class InvoiceUploadResponse(BaseModel):
    """Presigned S3 upload URL response."""

    invoice_id: str
    upload_url: str
    s3_key: str
    expires_in_seconds: int
    quota: UploadQuotaResponse


class InvoiceReviewRequest(BaseModel):
    """Human-verified correction payload for an extracted invoice."""

    review_status: Literal["needs_review", "reviewed", "rejected"] = "reviewed"
    invoice_number: str | None = None
    vendor_name: str | None = None
    vendor_tax_id: str | None = None
    issue_date: str | None = None
    due_date: str | None = None
    currency: str | None = None
    subtotal: float | None = None
    tax_amount: float | None = None
    total_amount: float | None = None
    key_value_pairs: dict[str, Any] | None = None
    line_items: list[LineItemSchema] | None = None
    corrections: dict[str, Any] = Field(default_factory=dict)


class InvoiceResponse(BaseModel):
    """Complete invoice details response."""

    invoice_id: str
    user_id: str
    invoice_number: str
    vendor_name: str
    vendor_tax_id: str | None = None
    issue_date: str
    due_date: str | None = None
    currency: str
    subtotal: float
    tax_amount: float
    total_amount: float
    status: Literal["UPLOADED", "PROCESSING", "PROCESSED", "FAILED"]
    confidence_score: float
    line_items: list[LineItemSchema] = Field(default_factory=list)
    tax_breakdowns: list[TaxBreakdownSchema] = Field(default_factory=list)

    # Dynamic key-value pairs & schema-free data
    document_title: str | None = None
    key_value_pairs: dict[str, Any] = Field(default_factory=dict)
    tables: list[dict[str, Any]] = Field(default_factory=list)
    extracted_data: dict[str, Any] = Field(default_factory=dict)
    raw_summary: str | None = None

    s3_key: str
    document_url: str | None = None
    error_message: str | None = None
    review_status: Literal["needs_review", "reviewed", "rejected"] = "needs_review"
    reviewed_by: str | None = None
    reviewed_at: str | None = None
    corrections: dict[str, Any] = Field(default_factory=dict)
    created_at: str
    updated_at: str | None = None
