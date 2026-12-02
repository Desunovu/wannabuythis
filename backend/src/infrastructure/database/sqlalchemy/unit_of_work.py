from collections.abc import Iterable
from typing import Any

from sqlalchemy.orm import sessionmaker

from src.infrastructure.database.sqlalchemy.repositories.refresh_token_repository import (
    SQLAlchemyRefreshTokenRepository,
)
from src.infrastructure.database.sqlalchemy.repositories.user_repository import (
    SQLAlchemyUserRepository,
)
from src.infrastructure.database.sqlalchemy.repositories.wishlist_repository import (
    SQLAlchemyWishlistRepository,
)
from src.shared.application.uow import UnitOfWork
from src.shared.ports.repository import BaseRepository


class SQLAlchemyUnitOfWork(UnitOfWork):
    def __init__(self, session_factory: sessionmaker):
        self.session_factory = session_factory

    @property
    def aggregate_repositories(self) -> Iterable[BaseRepository[Any]]:
        return (self.user_repository, self.wishlist_repository)

    def _commit(self):
        self.session.commit()

    def _rollback(self):
        self.session.rollback()

    def __enter__(self):
        self.session = self.session_factory()
        self.user_repository = SQLAlchemyUserRepository(self.session)
        self.refresh_token_repository = SQLAlchemyRefreshTokenRepository(self.session)
        self.wishlist_repository = SQLAlchemyWishlistRepository(self.session)
        return super().__enter__()

    def __exit__(self, exc_type, exc_val, exc_tb):
        try:
            if exc_type is not None:
                self._rollback()
        finally:
            self.session.close()
