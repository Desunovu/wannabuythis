import datetime
from typing import Protocol

from src.modules.users.domain.tokens import RefreshToken


class RefreshTokenStore(Protocol):
    def add(self, refresh_token: RefreshToken) -> None: ...

    def get_by_hash(self, token_hash: str) -> RefreshToken | None: ...

    def revoke(self, token_hash: str, revoked_at: datetime.datetime) -> None: ...

    def revoke_if_active(
        self, token_hash: str, revoked_at: datetime.datetime
    ) -> bool: ...

    def revoke_all_for_user(
        self, username: str, revoked_at: datetime.datetime
    ) -> None: ...
