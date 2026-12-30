"""Shared route dependencies."""
from typing import Optional

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from .auth_utils import decode_token

_bearer = HTTPBearer(auto_error=False)      # we raise our own 401, the same for "missing" and "invalid"


def require_user(credentials: Optional[HTTPAuthorizationCredentials] = Depends(_bearer)) -> dict:
    """Allow the request only with a valid login token in `Authorization: Bearer <token>`."""
    payload = decode_token(credentials.credentials) if credentials else None
    if not payload:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Please sign in again.",
                            headers={"WWW-Authenticate": "Bearer"})
    return payload
