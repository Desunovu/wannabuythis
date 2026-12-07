from collections.abc import Iterable
from typing import Any

from sqlalchemy.orm import Session

from src.modules.users.adapters.sqlalchemy.user_repository import (
    SQLAlchemyUserRepository,
)
from src.modules.wishlists.adapters.sqlalchemy.wishlist_repository import (
    SQLAlchemyWishlistRepository,
)
from src.shared.application.uow import UnitOfWork
from src.shared.ports.repository import BaseRepository


class SQLAlchemyUnitOfWork(UnitOfWork):
    """Transaction boundary over a request-scoped Session."""

    def __init__(self, session: Session):
        self.session = session

    @property
    def aggregate_repositories(self) -> Iterable[BaseRepository[Any]]:
        return (self.user_repository, self.wishlist_repository)

    def _commit(self):
        self.session.commit()

    def _rollback(self):
        self.session.rollback()

    def __enter__(self):
        self.user_repository = SQLAlchemyUserRepository(self.session)
        self.wishlist_repository = SQLAlchemyWishlistRepository(self.session)
        return super().__enter__()
