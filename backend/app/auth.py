"""
Peblo TV Mini — Role-based authentication.

Two roles actually enforced on every endpoint:
  - editor: CRUD on shows/seasons/episodes, upload artwork, view validation report
  - admin: everything editor can do + publish catalogue

Implementation: Bearer token auth via Authorization header.
Tokens are set via env vars. In production you'd use JWT or OAuth2.
"""
from fastapi import Depends, HTTPException, status, Header
from typing import Optional
from app.config import settings


class User:
    """Represents an authenticated user with a role."""
    def __init__(self, role: str, token: str):
        self.role = role
        self.token = token

    @property
    def is_admin(self) -> bool:
        return self.role == "admin"

    @property
    def is_editor(self) -> bool:
        return self.role in ("editor", "admin")  # admin can do everything editor can


def _extract_token(authorization: Optional[str]) -> str:
    """Extract bearer token from Authorization header."""
    if not authorization:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authorization header is required. Use 'Bearer <token>'.",
        )
    parts = authorization.split(" ")
    if len(parts) != 2 or parts[0].lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authorization format. Use 'Bearer <token>'.",
        )
    return parts[1]


def _authenticate(token: str) -> User:
    """Map token to user role."""
    if token == settings.ADMIN_TOKEN:
        return User(role="admin", token=token)
    elif token == settings.EDITOR_TOKEN:
        return User(role="editor", token=token)
    else:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token. Please check your credentials.",
        )


async def get_current_user(authorization: Optional[str] = Header(None)) -> User:
    """
    FastAPI dependency: authenticate any user (editor or admin).
    Used on all admin endpoints.
    """
    token = _extract_token(authorization)
    return _authenticate(token)


async def require_editor(user: User = Depends(get_current_user)) -> User:
    """
    FastAPI dependency: require at least editor role.
    Editors can: CRUD shows/seasons/episodes, upload artwork, view validation report.
    """
    if not user.is_editor:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You need editor or admin permissions for this action.",
        )
    return user


async def require_admin(user: User = Depends(get_current_user)) -> User:
    """
    FastAPI dependency: require admin role.
    Admins can: everything editor can + publish catalogue.
    """
    if not user.is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You need admin permissions to publish. Contact your administrator.",
        )
    return user
