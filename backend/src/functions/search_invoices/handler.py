"""Lambda handler for searching invoices by content, line items, and metadata."""

from typing import Any

from aws_lambda_powertools.utilities.typing import LambdaContext
from pydantic import ValidationError

from src.core.logging import logger
from src.schemas.search import InvoiceSearchRequest
from src.services.invoice.search_service import SearchService
from src.utils.responses import error_response, success_response
from src.utils.security import get_authenticated_user_id

search_service = SearchService()


def handler(event: dict[str, Any], context: LambdaContext | None = None) -> dict[str, Any]:
    """Handle GET /invoices/search requests."""
    http_method = event.get("httpMethod", "GET")

    if http_method == "OPTIONS":
        return success_response({"status": "ok"})

    # Require authenticated user
    user_id = get_authenticated_user_id(event)
    if not user_id:
        return error_response("Unauthorized: Valid authentication required", status_code=401)

    params = event.get("queryStringParameters") or {}

    try:
        min_amount = float(params["min_amount"]) if params.get("min_amount") else None
        max_amount = float(params["max_amount"]) if params.get("max_amount") else None
        limit = int(params["limit"]) if params.get("limit") else 20

        search_req = InvoiceSearchRequest(
            query=params.get("q") or params.get("query"),
            vendor=params.get("vendor"),
            status=params.get("status"),
            min_amount=min_amount,
            max_amount=max_amount,
            limit=limit,
        )

        results = search_service.search(user_id=user_id, params=search_req)
        return success_response(results.model_dump(), status_code=200)

    except ValidationError as e:
        return error_response("Invalid search query parameters", status_code=422, details=e.errors())
    except ValueError as e:
        return error_response(str(e), status_code=400)
    except Exception:
        logger.exception("Search failed")
        return error_response("Failed to execute invoice search", status_code=500)
