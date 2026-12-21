"""Custom authentication service for user registration and JWT issuance."""

import uuid

from src.core.logging import logger
from src.models.user import User
from src.repositories.user_repo import UserRepository
from src.schemas.auth import (
    TokenResponse,
    UserLoginRequest,
    UserProfileResponse,
    UserRegisterRequest,
)
from src.utils.security import create_access_token, hash_password, verify_password


class AuthService:
    """Manages user registration, credential verification, and JWT session tokens."""

    def __init__(self, user_repo: UserRepository | None = None) -> None:
        self.user_repo = user_repo or UserRepository()

    def register(self, req: UserRegisterRequest) -> TokenResponse:
        """Register a new user account if email is not already taken."""
        existing = self.user_repo.get_by_email(req.email)
        if existing:
            raise ValueError("An account with this email address already exists.")

        user_id = str(uuid.uuid4())
        hashed = hash_password(req.password)

        user = User(
            user_id=user_id,
            email=req.email.lower(),
            password_hash=hashed,
            full_name=req.full_name,
            plan_tier="free",
        )
        self.user_repo.save(user)

        token = create_access_token(user_id=user.user_id, email=user.email, plan_tier=user.plan_tier)
        logger.info(f"Registered user {user.user_id} with email {user.email}")

        return TokenResponse(
            access_token=token,
            token_type="Bearer",
            user_id=user.user_id,
            email=user.email,
            plan_tier=user.plan_tier,
        )

    def login(self, req: UserLoginRequest) -> TokenResponse:
        """Authenticate user credentials and issue a signed JWT access token."""
        user = self.user_repo.get_by_email(req.email)
        if not user or not verify_password(req.password, user.password_hash):
            raise ValueError("Invalid email or password.")

        token = create_access_token(user_id=user.user_id, email=user.email, plan_tier=user.plan_tier)
        logger.info(f"User {user.user_id} logged in successfully")

        return TokenResponse(
            access_token=token,
            token_type="Bearer",
            user_id=user.user_id,
            email=user.email,
            plan_tier=user.plan_tier,
        )

    def change_password(self, user_id: str, current_password: str, new_password: str) -> None:
        """Verify the current password and update the user's stored password hash."""
        user = self.user_repo.get_by_id(user_id)
        if not user:
            raise ValueError("User not found.")
        if not verify_password(current_password, user.password_hash):
            raise ValueError("Current password is incorrect.")
        if verify_password(new_password, user.password_hash):
            raise ValueError("New password must be different from the current password.")

        user.password_hash = hash_password(new_password)
        self.user_repo.save(user)
        logger.info(f"Password changed for user {user_id}")

    def get_profile(self, user_id: str) -> UserProfileResponse | None:
        """Fetch user profile information."""
        user = self.user_repo.get_by_id(user_id)
        if not user:
            return None
        return UserProfileResponse(
            user_id=user.user_id,
            email=user.email,
            full_name=user.full_name,
            plan_tier=user.plan_tier,
            created_at=user.created_at,
        )
