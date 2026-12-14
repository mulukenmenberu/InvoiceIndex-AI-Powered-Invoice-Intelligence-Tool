"""Lambda handler triggered by S3 ObjectCreated events for AI invoice extraction."""

import urllib.parse
from typing import Any

from aws_lambda_powertools.utilities.typing import LambdaContext

from src.core.logging import logger
from src.services.invoice.invoice_service import InvoiceService

invoice_service = InvoiceService()


def handler(event: dict[str, Any], context: LambdaContext | None = None) -> dict[str, Any]:
    """Process document when uploaded to S3 raw bucket."""
    logger.info(f"Process invoice handler invoked with event keys: {list(event.keys())}")

    processed_keys: list[str] = []
    errors: list[str] = []

    # 1. Standard S3 Notification Event
    records = event.get("Records", [])
    if records:
        for record in records:
            s3_info = record.get("s3", {})
            object_info = s3_info.get("object", {})
            raw_key = object_info.get("key")

            if not raw_key:
                continue

            s3_key = urllib.parse.unquote_plus(raw_key)

            # Ignore non-raw or system artifacts
            if not s3_key.startswith("raw/"):
                logger.info(f"Skipping non-raw object: {s3_key}")
                continue

            try:
                invoice = invoice_service.process_s3_document(s3_key)
                processed_keys.append(invoice.s3_key)
            except Exception as e:
                err_msg = str(e)[:200]
                logger.exception(f"Error processing {s3_key}: {err_msg}")
                errors.append(f"{s3_key}: {err_msg}")

    # 2. Direct Invocation or Test Payload support: { "s3_key": "raw/..." }
    elif "s3_key" in event:
        s3_key = event["s3_key"]
        try:
            invoice = invoice_service.process_s3_document(s3_key)
            processed_keys.append(invoice.s3_key)
        except Exception as e:
            err_msg = str(e)[:200]
            logger.exception(f"Error processing {s3_key}: {err_msg}")
            errors.append(f"{s3_key}: {err_msg}")

    return {
        "statusCode": 200 if not errors else 500,
        "processed_count": len(processed_keys),
        "processed_keys": processed_keys,
        "errors": errors,
    }
