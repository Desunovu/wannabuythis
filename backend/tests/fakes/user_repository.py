from src.modules.users.domain.exceptions import UserNotFound
from src.modules.users.domain.model import User
from src.modules.users.ports.user_repository import UserRepository


class FakeUserRepository(UserRepository):
    """In-memory implementation for unit tests."""

    def __init__(self, users: set[User]):
        super().__init__()
        self._users = users

    def _get_by_username(self, username: str, *, for_update: bool = True) -> User:
        try:
            user = next(user for user in self._users if user.username == username)
        except StopIteration:
            raise UserNotFound(username=username)
        return user

    def _get_by_email(self, email: str) -> User:
        try:
            user = next(user for user in self._users if user.email == email)
        except StopIteration:
            raise UserNotFound(username=email)
        return user

    def _add(self, user: User):
        self._users.add(user)
