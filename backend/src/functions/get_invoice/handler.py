"""Lambda handler for retrieving invoice details and presigned download URL."""

import json
from typing import Any

from pydantic import ValidationError

from aws_lambda_powertools.utilities.typing import LambdaContext

from src.core.logging import logger
from src.schemas.invoice import InvoiceReviewRequest
from src.services.invoice.invoice_service import InvoiceService
from src.utils.responses import error_response, success_response
from src.utils.security import get_authenticated_user_id

invoice_service = InvoiceService()


def handler(event: dict[str, Any], context: LambdaContext | None = None) -> dict[str, Any]:
    """Handle GET /invoices/{id} request."""
    http_method = event.get("httpMethod", "GET")

    if http_method == "OPTIONS":
        return success_response({"status": "ok"})

    # Require authenticated user
    user_id = get_authenticated_user_id(event)
    if not user_id:
        return error_response("Unauthorized: Valid authentication required", status_code=401)

    path_params = event.get("pathParameters") or {}
    invoice_id = path_params.get("id") or path_params.get("invoice_id") or path_params.get("invoiceId")

    if not invoice_id:
        return error_response("Missing invoice id path parameter", status_code=400)

    try:
        if http_method == "PUT":
            body = json.loads(event.get("body", "{}"))
            review_request = InvoiceReviewRequest(**body)
            invoice = invoice_service.review_invoice(
                user_id=user_id,
                invoice_id=invoice_id,
                reviewer_id=user_id,
                request=review_request,
            )
            if not invoice:
                return error_response(f"Invoice {invoice_id} not found", status_code=404)
            return success_response(invoice.model_dump(), status_code=200)

        invoice = invoice_service.get_invoice_details(user_id=user_id, invoice_id=invoice_id)
        if not invoice:
            return error_response(f"Invoice {invoice_id} not found", status_code=404)

        return success_response(invoice.model_dump(), status_code=200)
    except ValidationError as e:
        return error_response("Invalid review values", status_code=422, details=e.errors())
    except Exception as e:
        logger.exception(f"Failed to fetch invoice {invoice_id}: {e}")
        return error_response("Failed to retrieve invoice", status_code=500)
