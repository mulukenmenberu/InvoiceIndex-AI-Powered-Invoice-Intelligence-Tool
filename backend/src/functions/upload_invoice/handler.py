"""Lambda handler for initiating invoice uploads and generating S3 presigned PUT URLs."""

import json
from typing import Any

from aws_lambda_powertools.utilities.typing import LambdaContext
from pydantic import ValidationError

from src.core.logging import logger
from src.schemas.invoice import InvoiceUploadRequest
from src.services.invoice.invoice_service import InvoiceService
from src.utils.responses import error_response, success_response
from src.utils.security import get_authenticated_user_id

invoice_service = InvoiceService()


def handler(event: dict[str, Any], context: LambdaContext | None = None) -> dict[str, Any]:
    """Handle POST /invoices/upload request."""
    http_method = event.get("httpMethod", "POST")

    if http_method == "OPTIONS":
        return success_response({"status": "ok"})

    # Require authenticated user
    user_id = get_authenticated_user_id(event)
    if not user_id:
        return error_response("Unauthorized: Valid authentication required", status_code=401)

    try:
        body = json.loads(event.get("body", "{}"))
        raw_path = event.get("path", "") or event.get("rawPath", "")
        if raw_path.endswith("/quota"):
            return success_response(invoice_service.user_repo.get_daily_upload_quota(user_id))
        if raw_path.endswith("/cancel"):
            cancelled = invoice_service.cancel_upload(user_id=user_id, invoice_id=str(body.get("invoice_id", "")))
            if not cancelled:
                return error_response("Invoice upload not found", status_code=404)
            quota = invoice_service.user_repo.get_daily_upload_quota(user_id)
            return success_response({"cancelled": True, "quota": quota})

        upload_req = InvoiceUploadRequest(**body)

        result = invoice_service.initiate_upload(
            user_id=user_id,
            file_name=upload_req.file_name,
            content_type=upload_req.content_type,
        )

        return success_response(result.model_dump(), status_code=201)

    except ValidationError as e:
        return error_response("Invalid upload parameters", status_code=422, details=e.errors())
    except ValueError as e:
        return error_response(str(e), status_code=400)
    except Exception:
        logger.exception("Failed to generate upload URL")
        return error_response("Failed to initiate upload due to an internal server error", status_code=500)
