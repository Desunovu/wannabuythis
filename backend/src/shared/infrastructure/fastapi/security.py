from collections.abc import Callable
from typing import Annotated

from fastapi import Depends
from fastapi.security import OAuth2PasswordBearer

from src.shared.exceptions import NotFoundException, Unauthorized

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")
oauth2_scheme_optional = OAuth2PasswordBearer(tokenUrl="/auth/login", auto_error=False)

BearerToken = Annotated[str, Depends(oauth2_scheme)]
OptionalBearerToken = Annotated[str | None, Depends(oauth2_scheme_optional)]


def resolve_optional_token[T](
    token: str | None, resolve: Callable[[str], T]
) -> T | None:
    """Resolve an optional token, treating invalid or unknown users as anonymous."""
    if token is None:
        return None
    try:
        return resolve(token)
    except (Unauthorized, NotFoundException):
        return None
