from collections.abc import Iterable

from src.modules.users.domain.exceptions import UserNotFound
from src.modules.users.domain.model import User
from src.modules.users.ports.user_repository import UserRepository
from src.shared.application.uow import UnitOfWork


class FakeUserRepository(UserRepository):
    """In-memory implementation for unit tests."""

    def __init__(self, uow: UnitOfWork, users: Iterable[User] = ()):
        super().__init__(uow)
        self._users: dict[str, User] = {str(user.username): user for user in users}

    def _get_by_username(self, username: str, *, for_update: bool = True) -> User:
        try:
            return self._users[username]
        except KeyError:
            raise UserNotFound(username=username)

    def _username_exists(self, username: str) -> bool:
        return username in self._users

    def _email_exists(self, email: str) -> bool:
        return any(user.email == email for user in self._users.values())

    def _add(self, user: User):
        self._users[user.username] = user
