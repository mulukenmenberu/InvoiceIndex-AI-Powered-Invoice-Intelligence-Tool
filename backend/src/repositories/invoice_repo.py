"""DynamoDB repository for invoice document data."""

import os
from typing import Any

from boto3.dynamodb.conditions import Key
from botocore.exceptions import ClientError

from src.core.config import get_settings
from src.core.logging import logger
from src.models.invoice import Invoice
from src.services.aws.client_factory import get_dynamodb_resource


class InvoiceRepository:
    """Manages CRUD operations and queries for Invoice records in DynamoDB."""

    def __init__(self, dynamodb_resource: Any = None, table_name: str | None = None) -> None:
        self.settings = get_settings()
        self.resource = dynamodb_resource or get_dynamodb_resource()
        self.table = self.resource.Table(table_name or self.settings.dynamodb_invoice_table)

    def save(self, invoice: Invoice) -> None:
        """Persist or update an invoice document record."""
        try:
            item = invoice.to_dynamodb_item()
            self.table.put_item(Item=item)
            logger.info(f"Saved invoice {invoice.invoice_id} for user {invoice.user_id}")
        except ClientError as e:
            logger.error(f"Failed to put invoice item: {e}")
            raise

    def get_by_id(self, user_id: str, invoice_id: str) -> Invoice | None:
        """Fetch invoice by user ID and invoice ID."""
        try:
            response = self.table.get_item(
                Key={
                    "pk": f"USER#{user_id}",
                    "sk": f"INVOICE#{invoice_id}",
                }
            )
            item = response.get("Item")
            if not item:
                return None
            return Invoice.from_dynamodb_item(item)
        except ClientError as e:
            logger.error(f"Failed to get invoice {invoice_id}: {e}")
            raise

    def list_by_user(
        self,
        user_id: str,
        limit: int = 50,
        exclusive_start_key: dict[str, Any] | None = None,
    ) -> list[Invoice]:
        """List all invoices belonging to a specific user, sorted by date, paginating across DynamoDB responses."""
        try:
            invoices: list[Invoice] = []
            current_key = exclusive_start_key

            while len(invoices) < limit:
                batch_limit = min(limit - len(invoices), 100)
                query_kwargs: dict[str, Any] = {
                    "KeyConditionExpression": Key("pk").eq(f"USER#{user_id}")
                    & Key("sk").begins_with("INVOICE#"),
                    "Limit": batch_limit,
                    "ScanIndexForward": False,
                }
                if current_key:
                    query_kwargs["ExclusiveStartKey"] = current_key

                response = self.table.query(**query_kwargs)
                items = response.get("Items", [])
                invoices.extend(Invoice.from_dynamodb_item(i) for i in items)

                current_key = response.get("LastEvaluatedKey")
                if not current_key:
                    break

            return invoices[:limit]
        except ClientError as e:
            logger.error(f"Failed to list invoices for user {user_id}: {e}")
            raise

    def delete(self, user_id: str, invoice_id: str) -> None:
        """Delete an invoice item from DynamoDB."""
        try:
            self.table.delete_item(
                Key={
                    "pk": f"USER#{user_id}",
                    "sk": f"INVOICE#{invoice_id}",
                }
            )
            logger.info(f"Deleted invoice {invoice_id} for user {user_id}")
        except ClientError as e:
            logger.error(f"Failed to delete invoice {invoice_id}: {e}")
            raise

    @staticmethod
    def parse_s3_key(s3_key: str) -> tuple[str, str] | None:
        """Derive user_id and invoice_id from the canonical S3 key: raw/{user_id}/{invoice_id}{ext}."""
        clean_key = s3_key.strip("/")
        parts = clean_key.split("/")
        if len(parts) >= 3 and parts[0] == "raw":
            user_id = parts[1]
            filename = parts[-1]
            invoice_id = os.path.splitext(filename)[0]
            if user_id and invoice_id:
                return user_id, invoice_id
        return None

    def find_by_s3_key(self, s3_key: str) -> Invoice | None:
        """Locate invoice record by deriving primary key from canonical S3 key.

        Avoids full table scans by extracting user_id and invoice_id directly
        from the canonical storage path (raw/{user_id}/{invoice_id}.{ext})
        and performing an O(1) point lookup on (pk=USER#{user_id}, sk=INVOICE#{invoice_id}).
        """
        parsed = self.parse_s3_key(s3_key)
        if parsed:
            user_id, invoice_id = parsed
            return self.get_by_id(user_id, invoice_id)

        logger.warning(f"Could not locate invoice for non-canonical S3 key: {s3_key}")
        return None

    def search(
        self,
        user_id: str,
        query_text: str | None = None,
        vendor: str | None = None,
        status: str | None = None,
        min_amount: float | None = None,
        max_amount: float | None = None,
        limit: int = 50,
        max_scanned_items: int = 1000,
    ) -> list[Invoice]:
        """Search and filter invoices for a user using token matching and attribute filters across paginated DynamoDB responses."""
        try:
            filtered: list[Invoice] = []
            tokens = [t.lower().strip() for t in (query_text or "").split() if t.strip()]
            current_key = None
            total_scanned = 0

            while len(filtered) < limit:
                batch_limit = max(limit * 2, 50)
                query_kwargs: dict[str, Any] = {
                    "KeyConditionExpression": Key("pk").eq(f"USER#{user_id}")
                    & Key("sk").begins_with("INVOICE#"),
                    "Limit": batch_limit,
                    "ScanIndexForward": False,
                }
                if current_key:
                    query_kwargs["ExclusiveStartKey"] = current_key

                response = self.table.query(**query_kwargs)
                items = response.get("Items", [])
                total_scanned += len(items)

                for item in items:
                    inv = Invoice.from_dynamodb_item(item)

                    # Status filter
                    if status and inv.status.upper() != status.strip().upper():
                        continue

                    # Vendor filter
                    if vendor and vendor.lower() not in inv.vendor_name.lower():
                        continue

                    # Amount ranges
                    if min_amount is not None and inv.total_amount < min_amount:
                        continue
                    if max_amount is not None and inv.total_amount > max_amount:
                        continue

                    # Text query token check across vendor, number, line items, and dynamic key-value tokens
                    if tokens:
                        inv_token_set = set(inv.search_tokens) if inv.search_tokens else set(inv.generate_search_tokens())
                        matches_all = True
                        for tok in tokens:
                            if not any(tok in t for t in inv_token_set):
                                matches_all = False
                                break
                        if not matches_all:
                            continue

                    filtered.append(inv)
                    if len(filtered) >= limit:
                        break

                current_key = response.get("LastEvaluatedKey")
                if not current_key or total_scanned >= max_scanned_items:
                    break

            return filtered[:limit]
        except ClientError as e:
            logger.error(f"Search failed for user {user_id}: {e}")
            raise
