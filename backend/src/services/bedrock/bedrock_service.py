"""Amazon Bedrock multi-modal vision service for automated invoice extraction."""

import base64
import json
import re
from typing import Any

from botocore.exceptions import ClientError

from src.core.config import get_settings
from src.core.logging import logger
from src.schemas.invoice import InvoiceExtractionResult, LineItemSchema, TaxBreakdownSchema
from src.services.aws.client_factory import get_bedrock_runtime_client

EXTRACTION_SYSTEM_PROMPT = """You are an expert AI financial document extraction engine.
Analyze the provided invoice or receipt document (PDF or image) from any country, language, or company.
Since invoice formats vary widely internationally, extract all titles, headings, and data as dynamic key-value pairs and structured tables.

Respond ONLY with a valid JSON object matching this exact specification:
{
  "document_title": "string or null (e.g. Tax Invoice, Commercial Invoice, Receipt, Facture, Rechnung)",
  "key_value_pairs": {
    "Header or Label Name": "Extracted string/number value"
    // e.g. "Vendor / Company": "...", "Invoice ID": "...", "Date": "...", "Tax Registration / VAT ID": "...", "Subtotal": "...", "Tax / VAT": "...", "Total": "..."
  },
  "tables": [
    {
      "name": "Line Items / Services",
      "headers": ["Description", "Quantity", "Price", "Amount"],
      "rows": [
        {"Description": "...", "Quantity": "...", "Price": "...", "Amount": "..."}
      ]
    }
  ],
  "line_items": [
    {
      "description": "item description",
      "quantity": 1.0,
      "unit_price": 0.0,
      "amount": 0.0,
      "sku": "optional sku/code"
    }
  ],
  "tax_breakdowns": [
    {
      "tax_type": "VAT / GST / Sales Tax / MwSt",
      "rate_percentage": 20.0,
      "amount": 0.0
    }
  ],
  "normalized": {
    "vendor_name": "inferred vendor or company name",
    "vendor_tax_id": "inferred tax or VAT ID or null",
    "invoice_number": "inferred invoice number or identifier",
    "issue_date": "YYYY-MM-DD or document date",
    "due_date": "YYYY-MM-DD or null",
    "currency": "USD, EUR, GBP, or detected currency",
    "subtotal": 0.0,
    "tax_amount": 0.0,
    "total_amount": 0.0
  },
  "confidence_score": 98.5,
  "raw_summary": "one sentence summarizing the document"
}
Do not include any conversational preamble, explanations, or markdown fences. Output valid JSON only."""


class BedrockExtractionService:
    """Manages document analysis through Amazon Bedrock Foundation Models."""

    MAX_DOCUMENT_SIZE_BYTES: int = 4_500_000  # 4.5 MB Bedrock payload limit
    SUPPORTED_CONTENT_TYPES: set[str] = {
        "application/pdf",
        "image/png",
        "image/jpeg",
    }

    def __init__(self, bedrock_client: Any = None, model_id: str | None = None) -> None:
        self.settings = get_settings()
        self.client = bedrock_client or get_bedrock_runtime_client()
        self.model_id = model_id or self.settings.bedrock_model_id

        # Verify model support
        if not self.is_model_supported(self.model_id):
            logger.warning(
                f"Configured model '{self.model_id}' may not support "
                "the Anthropic Claude multimodal document/image vision format."
            )

    @staticmethod
    def is_model_supported(model_id: str) -> bool:
        """Verify that configured Bedrock model ID supports Anthropic Claude vision and document input."""
        lower = model_id.lower()
        return ("claude-3" in lower or "claude-v3" in lower) and (
            "anthropic" in lower or lower.startswith(("us.", "eu.", "apac."))
        )

    def extract_invoice_data(
        self,
        document_bytes: bytes,
        content_type: str,
    ) -> InvoiceExtractionResult:
        """Process document bytes using Bedrock Claude Vision and parse structured output.

        Validates input constraints (size limits, allowed MIME types), constructs
        multimodal content blocks, invokes Bedrock with error/throttling resilience,
        and parses output with fallback for truncated or code-fenced JSON.
        """
        # 1. Validate document input constraints
        if not document_bytes:
            raise ValueError("Document is empty (0 bytes). Cannot extract invoice data.")

        doc_size = len(document_bytes)
        if doc_size > self.MAX_DOCUMENT_SIZE_BYTES:
            raise ValueError(
                f"Document size ({doc_size} bytes) exceeds the maximum allowed limit of "
                f"{self.MAX_DOCUMENT_SIZE_BYTES} bytes (4.5 MB) for Bedrock processing."
            )

        # Normalize and validate content type
        normalized_content_type = content_type.strip().lower()
        if normalized_content_type == "image/jpg":
            normalized_content_type = "image/jpeg"

        if normalized_content_type not in self.SUPPORTED_CONTENT_TYPES:
            allowed = ", ".join(sorted(self.SUPPORTED_CONTENT_TYPES))
            raise ValueError(
                f"Unsupported content type '{content_type}' for Bedrock extraction. "
                f"Supported types: {allowed}"
            )

        base64_data = base64.b64encode(document_bytes).decode("utf-8")

        # Prepare multimodal content block based on document format
        content_blocks: list[dict[str, Any]] = []

        if normalized_content_type == "application/pdf":
            content_blocks.append(
                {
                    "type": "document",
                    "source": {
                        "type": "base64",
                        "media_type": "application/pdf",
                        "data": base64_data,
                    },
                }
            )
        else:
            # Image format (image/png or image/jpeg)
            media_type = "image/png" if "png" in normalized_content_type else "image/jpeg"
            content_blocks.append(
                {
                    "type": "image",
                    "source": {
                        "type": "base64",
                        "media_type": media_type,
                        "data": base64_data,
                    },
                }
            )

        content_blocks.append(
            {
                "type": "text",
                "text": "Extract all invoice data, line items, taxes, and vendor details into the requested JSON schema.",
            }
        )

        request_body = {
            "anthropic_version": "bedrock-2023-05-31",
            "max_tokens": 4096,
            "temperature": 0.0,
            "system": EXTRACTION_SYSTEM_PROMPT,
            "messages": [
                {
                    "role": "user",
                    "content": content_blocks,
                }
            ],
        }

        try:
            logger.info(
                f"Invoking Bedrock model {self.model_id} for content type {normalized_content_type} "
                f"(size: {doc_size} bytes)"
            )
            response = self.client.invoke_model(
                modelId=self.model_id,
                contentType="application/json",
                accept="application/json",
                body=json.dumps(request_body),
            )

            response_body = json.loads(response["body"].read().decode("utf-8"))

            stop_reason = response_body.get("stop_reason")
            if stop_reason == "max_tokens":
                logger.warning(
                    f"Bedrock generation reached max_tokens limit for model {self.model_id}; "
                    "output may be truncated."
                )

            raw_text = ""
            for item in response_body.get("content", []):
                if item.get("type") == "text":
                    raw_text += item.get("text", "")

            if not raw_text.strip():
                raise ValueError("Bedrock model returned an empty text response.")

            return self._parse_model_output(raw_text)

        except ClientError as e:
            error_code = e.response.get("Error", {}).get("Code", "ClientError")
            error_msg = e.response.get("Error", {}).get("Message", str(e))
            if error_code in ("ThrottlingException", "RequestLimitExceeded", "TooManyRequestsException"):
                logger.warning(f"Bedrock service rate limit exceeded ({error_code}): {error_msg}")
                raise ValueError(f"Bedrock service throttling: {error_msg}") from e
            elif error_code == "AccessDeniedException":
                logger.error(f"Bedrock access denied for model {self.model_id}: {error_msg}")
                raise PermissionError(f"Bedrock access denied for model {self.model_id}: {error_msg}") from e
            elif error_code == "ValidationException":
                logger.error(f"Bedrock validation error for model {self.model_id}: {error_msg}")
                raise ValueError(f"Bedrock validation error: {error_msg}") from e
            else:
                logger.error(f"Amazon Bedrock invocation error ({error_code}): {error_msg}")
                raise
        except Exception as e:
            logger.error(f"Failed to process Bedrock extraction response: {e}")
            raise

    @staticmethod
    def _attempt_json_repair(text: str) -> dict[str, Any] | None:
        """Attempt to repair truncated or lightly malformed JSON from an LLM response."""
        start = text.find("{")
        if start == -1:
            return None

        candidate = text[start:].strip()

        # Remove trailing commas before brackets or braces
        cleaned = re.sub(r",\s*([}\]])", r"\1", candidate)
        cleaned = re.sub(r",\s*$", "", cleaned)

        # Check for unterminated quotes
        quote_count = len(re.findall(r'(?<!\\)"', cleaned))
        if quote_count % 2 != 0:
            cleaned += '"'
        cleaned = re.sub(r":\s*$", ": null", cleaned)
        cleaned = re.sub(r",\s*$", "", cleaned)

        # Count unbalanced structures
        open_braces = cleaned.count("{") - cleaned.count("}")
        open_brackets = cleaned.count("[") - cleaned.count("]")

        if open_brackets > 0:
            cleaned += "]" * open_brackets
        if open_braces > 0:
            cleaned += "}" * open_braces

        try:
            return json.loads(cleaned)
        except json.JSONDecodeError:
            return None

    def _parse_model_output(self, raw_text: str) -> InvoiceExtractionResult:
        """Clean and convert model string output into InvoiceExtractionResult schema with resilient fallbacks."""
        cleaned = raw_text.strip()

        # 1. Strip markdown code fence blocks ```json ... ``` or ``` ... ```
        if "```" in cleaned:
            # First try regex to get the block inside fences
            fence_match = re.search(r"```(?:json)?\s*(\{.*?\})\s*```", cleaned, re.DOTALL)
            if fence_match:
                cleaned = fence_match.group(1).strip()
            else:
                cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned, flags=re.MULTILINE)
                cleaned = re.sub(r"\s*```$", "", cleaned, flags=re.MULTILINE).strip()

        data: dict[str, Any] | None = None

        # 2. Direct JSON decode attempt
        try:
            data = json.loads(cleaned)
        except json.JSONDecodeError:
            pass

        # 3. Fallback: locate outermost { and }
        if data is None:
            start = cleaned.find("{")
            end = cleaned.rfind("}")
            if start != -1 and end != -1 and end > start:
                try:
                    data = json.loads(cleaned[start : end + 1])
                except json.JSONDecodeError:
                    pass

        # 4. Fallback: repair truncated or malformed JSON (e.g. trailing commas, missing closing brackets)
        if data is None:
            data = self._attempt_json_repair(cleaned)

        if data is None:
            logger.error("Could not parse Bedrock output into valid JSON structure.")
            raise ValueError("Malformed or truncated JSON response received from Bedrock extraction model.")

        # Extract dynamic key-value pairs and tables
        key_value_pairs = data.get("key_value_pairs") or {}
        tables = data.get("tables") or []
        document_title = data.get("document_title")

        # Inferred normalized dictionary (or top-level attributes fallback)
        normalized = data.get("normalized") or {}

        vendor_name = (
            normalized.get("vendor_name")
            or data.get("vendor_name")
            or key_value_pairs.get("Vendor Name")
            or key_value_pairs.get("Vendor")
            or key_value_pairs.get("Company")
            or "Unknown Vendor"
        )

        invoice_number = (
            normalized.get("invoice_number")
            or data.get("invoice_number")
            or key_value_pairs.get("Invoice Number")
            or key_value_pairs.get("Invoice ID")
            or key_value_pairs.get("Bill Number")
            or key_value_pairs.get("Receipt #")
            or "UNKNOWN"
        )

        vendor_tax_id = (
            normalized.get("vendor_tax_id")
            or data.get("vendor_tax_id")
            or key_value_pairs.get("VAT ID")
            or key_value_pairs.get("Tax ID")
            or key_value_pairs.get("GSTIN")
            or key_value_pairs.get("SIRET")
        )

        issue_date = (
            normalized.get("issue_date")
            or data.get("issue_date")
            or key_value_pairs.get("Issue Date")
            or key_value_pairs.get("Date")
            or ""
        )

        due_date = (
            normalized.get("due_date")
            or data.get("due_date")
            or key_value_pairs.get("Due Date")
        )

        currency = (
            normalized.get("currency")
            or data.get("currency")
            or key_value_pairs.get("Currency")
            or "USD"
        )

        subtotal = float(normalized.get("subtotal") or data.get("subtotal") or 0.0)
        tax_amount = float(normalized.get("tax_amount") or data.get("tax_amount") or 0.0)
        total_amount = float(normalized.get("total_amount") or data.get("total_amount") or 0.0)

        # Construct LineItemSchema items safely
        line_items = [
            LineItemSchema(
                description=li.get("description", "Item"),
                quantity=float(li.get("quantity", 1.0)),
                unit_price=float(li.get("unit_price", 0.0)),
                amount=float(li.get("amount", 0.0)),
                sku=li.get("sku"),
            )
            for li in data.get("line_items", [])
        ]

        tax_breakdowns = [
            TaxBreakdownSchema(
                tax_type=tb.get("tax_type", "VAT"),
                rate_percentage=float(tb.get("rate_percentage", 0.0)),
                amount=float(tb.get("amount", 0.0)),
            )
            for tb in data.get("tax_breakdowns", [])
        ]

        return InvoiceExtractionResult(
            document_title=document_title,
            key_value_pairs=key_value_pairs,
            tables=tables,
            extracted_data=data,
            vendor_name=str(vendor_name),
            vendor_tax_id=str(vendor_tax_id) if vendor_tax_id else None,
            invoice_number=str(invoice_number),
            issue_date=str(issue_date),
            due_date=str(due_date) if due_date else None,
            currency=str(currency),
            subtotal=subtotal,
            tax_amount=tax_amount,
            total_amount=total_amount,
            confidence_score=float(data.get("confidence_score", 95.0)),
            line_items=line_items,
            tax_breakdowns=tax_breakdowns,
            raw_summary=data.get("raw_summary"),
        )
