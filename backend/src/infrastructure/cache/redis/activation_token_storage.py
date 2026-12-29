from datetime import timedelta
from typing import Protocol

from src.modules.users.ports.activation_token_storage import (
    ActivationTokenStorage,
)


class RedisClient(Protocol):
    def get(self, key: str) -> bytes | None: ...

    def set(self, key: str, value: str, ex: int | None = None) -> None: ...

    def delete(self, key: str) -> int: ...


class RedisActivationTokenStorage(ActivationTokenStorage):
    """Activation token storage with an injected Redis or FakeRedis client."""

    def __init__(self, redis_client: RedisClient, activation_token_lifetime: timedelta):
        self.redis_client = redis_client
        self._activation_token_ttl = int(activation_token_lifetime.total_seconds())

    @staticmethod
    def _key(username: str) -> str:
        return f"activation:{username}"

    def get_activation_token(self, username: str) -> str | None:
        token = self.redis_client.get(self._key(username))
        return token.decode() if token else None

    def save_activation_token(self, username: str, token: str) -> None:
        self.redis_client.set(self._key(username), token, ex=self._activation_token_ttl)

    def delete_activation_token(self, username: str) -> None:
        self.redis_client.delete(self._key(username))
