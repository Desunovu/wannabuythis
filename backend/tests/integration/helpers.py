from collections.abc import Generator
from contextlib import contextmanager

from dishka import Container
from fastapi import FastAPI
from fastapi.testclient import TestClient

from src.config import settings
from src.modules.users.domain.model import User
from src.modules.users.ports.refresh_token_store import RefreshTokenStore
from src.modules.users.ports.user_repository import UserRepository
from src.modules.wishlists.domain.model import Wishlist
from src.modules.wishlists.ports.wishlist_repository import WishlistRepository
from src.shared.application.access_tokens import create_access_token
from src.shared.application.uow import UnitOfWork


def _get_container(client: TestClient) -> Container:
    app = client.app
    assert isinstance(app, FastAPI)
    return app.state.dishka_container


@contextmanager
def app_request(client: TestClient) -> Generator[Container]:
    """Open a request container bound to the application."""
    container = _get_container(client)
    with container() as request_container:
        yield request_container


@contextmanager
def app_refresh_token_store(client: TestClient) -> Generator[RefreshTokenStore]:
    """Open the refresh token store bound to the application's request container."""
    with app_request(client) as request_container:
        yield request_container.get(RefreshTokenStore)


@contextmanager
def app_uow(client: TestClient) -> Generator[tuple[Container, UnitOfWork]]:
    """Open the request container and its unit of work."""
    with (
        app_request(client) as request_container,
        request_container.get(UnitOfWork) as uow,
    ):
        yield request_container, uow


def add_user_to_db(client: TestClient, user: User) -> None:
    with app_uow(client) as (request_container, uow):
        request_container.get(UserRepository).add(user)
        uow.commit()


def add_wishlist_to_db(client: TestClient, wishlist: Wishlist) -> None:
    with app_uow(client) as (request_container, uow):
        request_container.get(WishlistRepository).add(wishlist)
        uow.commit()


def add_authorization_header_to_client(client: TestClient, user: User) -> None:
    token = create_access_token(
        username=user.username, token_lifetime=settings.access_token_lifetime
    )
    client.headers = {"Authorization": f"Bearer {token}"}
