from src.modules.users.ports.activation_token_storage import (
    ActivationTokenStorage,
)
from src.modules.users.ports.email_change_code_storage import (
    EmailChangeCodeStorage,
    PendingEmailChange,
)


class FakeActivationTokenStorage(ActivationTokenStorage):
    def __init__(self):
        self._activation_tokens: dict[str, str] = {}
        self._resend_cooldowns: set[str] = set()
        self.delete_error: Exception | None = None

    def get_activation_token(self, username: str) -> None | str:
        return self._activation_tokens.get(username)

    def save_activation_token(self, username: str, token: str) -> None:
        self._activation_tokens[username] = token

    def delete_activation_token(self, username: str) -> None:
        if self.delete_error is not None:
            raise self.delete_error
        self._activation_tokens.pop(username, None)

    def try_acquire_resend_cooldown(self, username: str) -> bool:
        if username in self._resend_cooldowns:
            return False
        self._resend_cooldowns.add(username)
        return True

    def expire_resend_cooldown(self, username: str) -> None:
        self._resend_cooldowns.discard(username)


class FakeEmailChangeCodeStorage(EmailChangeCodeStorage):
    def __init__(self):
        self._pending: dict[str, PendingEmailChange] = {}

    def get(self, username: str) -> PendingEmailChange | None:
        return self._pending.get(username)

    def save(self, username: str, code: str, new_email: str) -> None:
        self._pending[username] = PendingEmailChange(code=code, new_email=new_email)

    def delete(self, username: str) -> None:
        self._pending.pop(username, None)
