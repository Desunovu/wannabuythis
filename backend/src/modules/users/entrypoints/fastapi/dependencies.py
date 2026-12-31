from typing import Annotated

from dishka.integrations.fastapi import FromDishka, inject_sync
from fastapi import Depends, HTTPException
from starlette.status import HTTP_403_FORBIDDEN

from src.modules.users.application.authenticator import UserAuthenticator
from src.modules.users.domain.model import User
from src.shared.infrastructure.fastapi.security import (
    BearerToken,
    OptionalBearerToken,
    resolve_optional_token,
)


@inject_sync
def get_current_user(
    token: BearerToken,
    authenticator: FromDishka[UserAuthenticator],
) -> User:
    return authenticator.get_user(token)


CurrentUserDependency = Annotated[User, Depends(get_current_user)]


@inject_sync
def get_optional_current_user(
    token: OptionalBearerToken,
    authenticator: FromDishka[UserAuthenticator],
) -> User | None:
    return resolve_optional_token(token, authenticator.get_user)


OptionalCurrentUserDependency = Annotated[
    User | None, Depends(get_optional_current_user)
]


def get_superuser(current_user: CurrentUserDependency) -> User:
    if not current_user.is_superuser:
        raise HTTPException(
            status_code=HTTP_403_FORBIDDEN, detail="Not enough permissions"
        )
    return current_user


CurrentAdminDependency = Annotated[User, Depends(get_superuser)]
