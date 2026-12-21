"""Lambda handler for authentication (signup, login, profile)."""

import json
from typing import Any

from aws_lambda_powertools.utilities.typing import LambdaContext
from pydantic import ValidationError

from src.core.logging import logger
from src.schemas.auth import ChangePasswordRequest, UserLoginRequest, UserRegisterRequest
from src.services.auth.auth_service import AuthService
from src.utils.responses import error_response, success_response
from src.utils.security import decode_access_token, extract_bearer_token

auth_service = AuthService()


def handler(event: dict[str, Any], context: LambdaContext | None = None) -> dict[str, Any]:
    """Route authentication requests: POST /auth/register, POST /auth/login, GET /auth/me."""
    http_method = event.get("httpMethod", "GET")
    raw_path = event.get("path", "") or event.get("rawPath", "")
    logger.info(f"Auth handler received {http_method} {raw_path}")

    # Handle CORS preflight
    if http_method == "OPTIONS":
        return success_response({"status": "ok"})

    # Parse body if present
    body = {}
    if event.get("body"):
        try:
            body = json.loads(event["body"]) if isinstance(event["body"], str) else event["body"]
        except Exception:
            return error_response("Invalid JSON request body", status_code=400)

    try:
        # 1. User Registration: POST /auth/register or POST /auth/signup
        if http_method == "POST" and any(raw_path.endswith(p) for p in ["/register", "/signup"]):
            req = UserRegisterRequest(**body)
            result = auth_service.register(req)
            return success_response(result.model_dump(), status_code=201)

        # 2. User Login: POST /auth/login
        if http_method == "POST" and raw_path.endswith("/login"):
            req = UserLoginRequest(**body)
            result = auth_service.login(req)
            return success_response(result.model_dump(), status_code=200)

        # 3. Password Change: PUT /auth/password
        if http_method in ('PUT', 'POST') and raw_path.endswith('/password'):
            payload = decode_access_token(extract_bearer_token(event) or '')
            if not payload:
                return error_response("Authorization token required", status_code=401)
            req = ChangePasswordRequest(**body)
            auth_service.change_password(payload["sub"], req.current_password, req.new_password)
            return success_response({"password_changed": True})

        # 4. User Profile: GET /auth/me
        if http_method == "GET" and raw_path.endswith("/me"):
            token = extract_bearer_token(event)
            if not token:
                return error_response("Authorization token required", status_code=401)

            payload = decode_access_token(token)
            if not payload:
                return error_response("Invalid or expired token", status_code=401)

            profile = auth_service.get_profile(payload["sub"])
            if not profile:
                return error_response("User not found", status_code=404)

            return success_response(profile.model_dump(), status_code=200)

        return error_response(f"Route not found: {http_method} {raw_path}", status_code=404)

    except ValidationError as e:
        return error_response("Validation error", status_code=422, details=e.errors())
    except ValueError as e:
        return error_response(str(e), status_code=400)
    except Exception as e:
        logger.exception(f"Unexpected error in auth handler: {e}")
        return error_response("Internal server error", status_code=500)
