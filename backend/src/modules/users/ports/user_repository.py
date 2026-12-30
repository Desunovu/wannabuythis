import abc

from src.modules.users.domain.exceptions import (
    UserActive,
    UserEmailExists,
    UserExists,
    UserNotActive,
)
from src.modules.users.domain.model import User
from src.shared.domain.username import normalize_username
from src.shared.ports.repository import BaseRepository


class UserRepository(BaseRepository[User]):
    def _get(self, username: str, *, for_update: bool = True) -> User:
        return self._get_by_username(
            normalize_username(username), for_update=for_update
        )

    def _identity(self, item: User) -> str:
        return item.username

    @abc.abstractmethod
    def _get_by_username(self, username: str, *, for_update: bool = True) -> User: ...

    @abc.abstractmethod
    def _username_exists(self, username: str) -> bool: ...

    @abc.abstractmethod
    def _email_exists(self, email: str) -> bool: ...

    @abc.abstractmethod
    def _add(self, user: User): ...

    def assert_user_does_not_exist(self, username: str):
        if self._username_exists(normalize_username(username)):
            raise UserExists(username=username)

    def assert_email_does_not_exist(self, email: str):
        if self._email_exists(email):
            raise UserEmailExists(email=email)

    def get_active_user(self, username: str) -> User:
        user = self.get(username)
        if not user.is_active:
            raise UserNotActive(username)
        return user

    def get_inactive_user(self, username: str) -> User:
        """Load an inactive user without locking; use get() for modifications."""
        user = self.get_readonly(username)
        if user.is_active:
            raise UserActive(username)
        return user
