"""Invoice domain entity."""

from dataclasses import asdict, dataclass, field
from datetime import UTC, datetime
from decimal import Decimal
from typing import Any


def _convert_floats_to_decimals(obj: Any) -> Any:
    """Recursively convert float values to Decimal for DynamoDB serialization."""
    if isinstance(obj, float):
        return Decimal(str(obj))
    if isinstance(obj, dict):
        return {k: _convert_floats_to_decimals(v) for k, v in obj.items()}
    if isinstance(obj, list):
        return [_convert_floats_to_decimals(i) for i in obj]
    return obj


def _convert_decimals_to_floats(obj: Any) -> Any:
    """Recursively convert Decimal values to float/int for JSON serialization."""
    if isinstance(obj, Decimal):
        return float(obj) if obj % 1 else int(obj)
    if isinstance(obj, dict):
        return {k: _convert_decimals_to_floats(v) for k, v in obj.items()}
    if isinstance(obj, list):
        return [_convert_decimals_to_floats(i) for i in obj]
    return obj


@dataclass
class Invoice:
    """Invoice entity stored in DynamoDB.

    Supports dynamic key-value pairs, arbitrary headings/titles, and flexible tables
    to accommodate diverse international formats and company-specific templates.
    """

    invoice_id: str
    user_id: str
    s3_key: str
    file_name: str
    content_type: str
    status: str = "UPLOADED"

    # Dynamic schema-free extraction fields (primary data store)
    document_title: str | None = None
    key_value_pairs: dict[str, Any] = field(default_factory=dict)
    tables: list[dict[str, Any]] = field(default_factory=list)
    extracted_data: dict[str, Any] = field(default_factory=dict)
    raw_summary: str | None = None

    # Normalized helper fields (inferred or extracted for fast querying/sorting)
    invoice_number: str = "UNKNOWN"
    vendor_name: str = "Unknown Vendor"
    vendor_tax_id: str | None = None
    issue_date: str = ""
    due_date: str | None = None
    currency: str = "USD"
    subtotal: float = 0.0
    tax_amount: float = 0.0
    total_amount: float = 0.0
    confidence_score: float = 0.0
    line_items: list[dict[str, Any]] = field(default_factory=list)
    tax_breakdowns: list[dict[str, Any]] = field(default_factory=list)

    # Search indexing tokens
    search_tokens: list[str] = field(default_factory=list)
    error_message: str | None = None
    quota_reserved: bool = False
    review_status: str = "needs_review"
    reviewed_by: str | None = None
    reviewed_at: str | None = None
    corrections: dict[str, Any] = field(default_factory=dict)
    created_at: str = ""
    updated_at: str = ""

    def __post_init__(self) -> None:
        now = datetime.now(UTC).isoformat()
        if not self.created_at:
            self.created_at = now
        if not self.updated_at:
            self.updated_at = now

    def generate_search_tokens(self) -> list[str]:
        """Produce normalized search tokens for fast content matching.

        Recursively extracts tokens from ANY key-value pair, table, heading,
        and nested JSON data so any company or country's format is searchable.
        """
        tokens: set[str] = set()

        def add_text_tokens(text: Any) -> None:
            if text is None:
                return
            if isinstance(text, (int, float, Decimal)):
                tokens.add(str(text).lower())
                return
            if isinstance(text, str):
                for word in text.replace("-", " ").replace("/", " ").replace("_", " ").split():
                    clean = word.strip().lower().strip(".,:;()[]{}'\"")
                    if len(clean) >= 2:
                        tokens.add(clean)

        def traverse(data: Any) -> None:
            if isinstance(data, dict):
                for k, v in data.items():
                    add_text_tokens(k)
                    traverse(v)
            elif isinstance(data, list):
                for item in data:
                    traverse(item)
            else:
                add_text_tokens(data)

        # 1. Index dynamic key-value pairs (both keys/titles and values)
        traverse(self.key_value_pairs)
        traverse(self.tables)
        traverse(self.extracted_data)

        # 2. Index common/normalized fields and summaries
        add_text_tokens(self.document_title)
        add_text_tokens(self.raw_summary)
        add_text_tokens(self.vendor_name)
        add_text_tokens(self.invoice_number)
        add_text_tokens(self.vendor_tax_id)
        add_text_tokens(self.currency)

        for item in self.line_items:
            traverse(item)

        return sorted(tokens)

    def to_dynamodb_item(self) -> dict[str, Any]:
        """Format as DynamoDB item with Decimal types."""
        self.search_tokens = self.generate_search_tokens()
        raw = asdict(self)
        raw["pk"] = f"USER#{self.user_id}"
        raw["sk"] = f"INVOICE#{self.invoice_id}"
        raw["gsi1pk"] = f"STATUS#{self.status}"
        raw["gsi1sk"] = f"DATE#{self.created_at}"
        return _convert_floats_to_decimals(raw)

    @classmethod
    def from_dynamodb_item(cls, item: dict[str, Any]) -> "Invoice":
        """Reconstruct Invoice instance from DynamoDB item."""
        clean = _convert_decimals_to_floats(item)
        return cls(
            invoice_id=clean.get("invoice_id", ""),
            user_id=clean.get("user_id", ""),
            s3_key=clean.get("s3_key", ""),
            file_name=clean.get("file_name", ""),
            content_type=clean.get("content_type", "application/pdf"),
            status=clean.get("status", "UPLOADED"),
            document_title=clean.get("document_title"),
            key_value_pairs=clean.get("key_value_pairs", {}),
            tables=clean.get("tables", []),
            extracted_data=clean.get("extracted_data", {}),
            raw_summary=clean.get("raw_summary"),
            invoice_number=clean.get("invoice_number", "UNKNOWN"),
            vendor_name=clean.get("vendor_name", "Unknown Vendor"),
            vendor_tax_id=clean.get("vendor_tax_id"),
            issue_date=clean.get("issue_date", ""),
            due_date=clean.get("due_date"),
            currency=clean.get("currency", "USD"),
            subtotal=float(clean.get("subtotal", 0.0)),
            tax_amount=float(clean.get("tax_amount", 0.0)),
            total_amount=float(clean.get("total_amount", 0.0)),
            confidence_score=float(clean.get("confidence_score", 0.0)),
            line_items=clean.get("line_items", []),
            tax_breakdowns=clean.get("tax_breakdowns", []),
            search_tokens=clean.get("search_tokens", []),
            error_message=clean.get("error_message"),
            quota_reserved=bool(clean.get("quota_reserved", False)),
            review_status=clean.get("review_status", "needs_review"),
            reviewed_by=clean.get("reviewed_by"),
            reviewed_at=clean.get("reviewed_at"),
            corrections=clean.get("corrections", {}),
            created_at=clean.get("created_at", ""),
            updated_at=clean.get("updated_at", ""),
        )
