import abc
from collections.abc import Iterable
from typing import TYPE_CHECKING, Any

from src.shared.ports.repository import BaseRepository

if TYPE_CHECKING:
    from src.modules.users.infrastructure.refresh_token_repository import (
        RefreshTokenRepository,
    )
    from src.modules.users.infrastructure.user_repository import UserRepository
    from src.modules.wishlists.infrastructure.wishlist_repository import (
        WishlistRepository,
    )


class UnitOfWork(abc.ABC):
    user_repository: "UserRepository"
    refresh_token_repository: "RefreshTokenRepository"
    wishlist_repository: "WishlistRepository"

    @property
    @abc.abstractmethod
    def aggregate_repositories(self) -> Iterable[BaseRepository[Any]]:
        """Repositories whose aggregate events are collected."""
        ...

    @abc.abstractmethod
    def _commit(self): ...

    def commit(self):
        self._commit()

    def collect_new_events(self):
        for repository in self.aggregate_repositories:
            for aggregate in repository.seen:
                while aggregate.events:
                    yield aggregate.events.pop(0)

    @abc.abstractmethod
    def _rollback(self): ...

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc_val, exc_tb):
        # A completed commit makes this a no-op; uncommitted changes are discarded.
        self._rollback()
