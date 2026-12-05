import abc
import datetime

from src.modules.users.domain.tokens import RefreshToken


class RefreshTokenStore(abc.ABC):
    @abc.abstractmethod
    def add(self, refresh_token: RefreshToken) -> None: ...

    @abc.abstractmethod
    def get_by_hash(self, token_hash: str) -> RefreshToken | None: ...

    @abc.abstractmethod
    def revoke(self, token_hash: str, revoked_at: datetime.datetime) -> None: ...

    @abc.abstractmethod
    def revoke_if_active(
        self, token_hash: str, revoked_at: datetime.datetime
    ) -> bool: ...

    @abc.abstractmethod
    def revoke_all_for_user(
        self, username: str, revoked_at: datetime.datetime
    ) -> None: ...
