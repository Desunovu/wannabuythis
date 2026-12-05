from collections.abc import Iterable
from typing import Any

from src.modules.users.ports.user_repository import UserRepository
from src.modules.wishlists.ports.wishlist_repository import WishlistRepository
from src.shared.application.uow import UnitOfWork
from src.shared.ports.repository import BaseRepository
from tests.fakes.user_repository import FakeUserRepository
from tests.fakes.wishlist_repository import FakeWishlistRepository


class FakeUnitOfWork(UnitOfWork):
    """In-memory unit of work for unit tests."""

    def __init__(self):
        self.user_repository: UserRepository = FakeUserRepository(users=set())
        self.wishlist_repository: WishlistRepository = FakeWishlistRepository(set())

    @property
    def aggregate_repositories(self) -> Iterable[BaseRepository[Any]]:
        return (self.user_repository, self.wishlist_repository)

    def _commit(self):
        pass

    def _rollback(self):
        pass
