"""Authentication API endpoints for signup, login, session inspection, and password recovery."""

from datetime import timedelta
import logging
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.deps import get_current_user
from app.core.security import create_access_token
from app.db.session import get_db
from app.models.user import User
from app.repositories.user_repository import user_repository
from app.schemas.user import (
    ForgotPasswordRequest,
    ForgotPasswordResponse,
    TokenResponse,
    UserCreate,
    UserLogin,
    UserResponse,
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/auth", tags=["Authentication"])


def build_user_response(user: User) -> UserResponse:
    """Transform User model to UserResponse schema."""
    return UserResponse(
        id=str(user.id),
        email=user.email,
        full_name=user.full_name,
        is_active=user.is_active,
        created_at=user.created_at,
    )


def build_token_response(user: User) -> TokenResponse:
    """Generate signed JWT access token and return token response."""
    expires_minutes = settings.ACCESS_TOKEN_EXPIRE_MINUTES
    token = create_access_token(
        subject=str(user.id),
        claims={"email": user.email, "name": user.full_name},
        expires_delta=timedelta(minutes=expires_minutes),
    )
    return TokenResponse(
        access_token=token,
        token_type="bearer",
        expires_in=expires_minutes * 60,
        user=build_user_response(user),
    )


@router.post(
    "/signup",
    response_model=TokenResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register Account",
)
async def signup(
    payload: UserCreate,
    db: Session = Depends(get_db),
) -> TokenResponse:
    """
    Register a new user account with validated credentials and return an access token.
    Password is securely hashed with NIST/OWASP scrypt.
    """
    existing_user = user_repository.get_by_email(db, payload.email)
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account is already registered with this email address.",
        )

    user = user_repository.create(db, payload)
    logger.info("New user registered id=%s email='%s'", user.id, user.email)
    return build_token_response(user)


@router.post(
    "/login",
    response_model=TokenResponse,
    status_code=status.HTTP_200_OK,
    summary="User Login",
)
async def login(
    payload: UserLogin,
    db: Session = Depends(get_db),
) -> TokenResponse:
    """
    Authenticate email and password credentials, returning a signed JWT access token.
    Uses constant-time comparison to prevent timing attacks.
    """
    user = user_repository.authenticate(db, payload.email, payload.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    logger.info("User authenticated id=%s email='%s'", user.id, user.email)
    return build_token_response(user)


@router.get(
    "/me",
    response_model=UserResponse,
    status_code=status.HTTP_200_OK,
    summary="Get Current User Profile",
)
async def get_me(
    current_user: User = Depends(get_current_user),
) -> UserResponse:
    """Return the profile of the currently authenticated user derived from the verified token."""
    return build_user_response(current_user)


@router.post(
    "/forgot-password",
    response_model=ForgotPasswordResponse,
    status_code=status.HTTP_200_OK,
    summary="Request Password Reset",
)
async def forgot_password(
    payload: ForgotPasswordRequest,
    db: Session = Depends(get_db),
) -> ForgotPasswordResponse:
    """
    Initiate password reset workflow. Always returns a neutral success message
    to prevent user email enumeration.
    """
    user = user_repository.get_by_email(db, payload.email)
    if user:
        logger.info("Password reset requested for user id=%s email='%s'", user.id, user.email)
        # In production with email delivery configured, a secure reset token would be emailed here.
    return ForgotPasswordResponse(
        message="If an account matches that email address, reset instructions will be sent."
    )
