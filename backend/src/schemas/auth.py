"""Authentication Pydantic schemas."""

from pydantic import BaseModel, EmailStr, Field


class UserRegisterRequest(BaseModel):
    """User registration payload."""

    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    full_name: str | None = Field(default=None, max_length=100)


class UserLoginRequest(BaseModel):
    """User login payload."""

    email: EmailStr
    password: str = Field(min_length=1)


class TokenResponse(BaseModel):
    """JWT token response."""

    access_token: str
    token_type: str = "Bearer"
    user_id: str
    email: str
    plan_tier: str = "free"


class ChangePasswordRequest(BaseModel):
    """Authenticated password change payload."""

    current_password: str = Field(min_length=1)
    new_password: str = Field(min_length=8, max_length=128)


class UserProfileResponse(BaseModel):
    """Public user profile data."""

    user_id: str
    email: str
    full_name: str | None = None
    plan_tier: str = "free"
    created_at: str
