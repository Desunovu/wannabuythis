from typing import Protocol

from src.shared.domain.username import Username


class AccessTokenAuthenticator(Protocol):
    """Resolves an access token to the authenticated active user's username."""

    def get_username(self, token: str) -> Username: ...
