from collections.abc import Iterable
from typing import Any

from src.modules.users.infrastructure.refresh_token_repository import (
    FakeRefreshTokenRepository,
)
from src.modules.users.infrastructure.user_repository import FakeUserRepository
from src.modules.wishlists.infrastructure.wishlist_repository import (
    FakeWishlistRepository,
)
from src.shared.application.uow import UnitOfWork
from src.shared.ports.repository import BaseRepository


class FakeUnitOfWork(UnitOfWork):
    """In-memory unit of work for unit tests."""

    def __init__(self):
        self.user_repository = FakeUserRepository(users=set())
        self.refresh_token_repository = FakeRefreshTokenRepository()
        self.wishlist_repository = FakeWishlistRepository(set())

    @property
    def aggregate_repositories(self) -> Iterable[BaseRepository[Any]]:
        return (self.user_repository, self.wishlist_repository)

    def _commit(self):
        pass

    def _rollback(self):
        pass
