import logging
from typing import Annotated
from uuid import UUID

from dishka.integrations.fastapi import FromDishka, inject_sync
from fastapi import Depends
from sqlalchemy.orm import Session

from src.modules.wishlists.domain.exceptions import WishlistNotFound
from src.modules.wishlists.queries import wishlist_queries
from src.shared.domain.username import Username
from src.shared.infrastructure.fastapi.security import (
    BearerToken,
    OptionalBearerToken,
    resolve_optional_token,
)
from src.shared.ports.access_token_authenticator import AccessTokenAuthenticator

logger = logging.getLogger(__name__)


@inject_sync
def get_current_username(
    token: BearerToken,
    authenticator: FromDishka[AccessTokenAuthenticator],
) -> Username:
    return authenticator.get_username(token)


CurrentUsernameDependency = Annotated[Username, Depends(get_current_username)]


@inject_sync
def get_optional_current_username(
    token: OptionalBearerToken,
    authenticator: FromDishka[AccessTokenAuthenticator],
) -> Username | None:
    return resolve_optional_token(token, authenticator.get_username)


OptionalCurrentUsernameDependency = Annotated[
    Username | None, Depends(get_optional_current_username)
]


@inject_sync
def get_wishlist_owner(
    wishlist_uuid: UUID,
    current_username: CurrentUsernameDependency,
    session: FromDishka[Session],
) -> Username:
    """Ensure the current user owns the wishlist, hiding its existence otherwise."""

    owner_username = wishlist_queries.get_wishlist_owner_username(
        session=session, uuid=wishlist_uuid
    )
    if current_username != owner_username:
        logger.warning(
            f"User '{current_username}' is not the owner of wishlist '{wishlist_uuid}'"
        )
        raise WishlistNotFound(wishlist_uuid)
    return current_username


WishlistOwnerDependency = Annotated[Username, Depends(get_wishlist_owner)]
