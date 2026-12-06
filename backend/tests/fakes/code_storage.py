from src.modules.users.ports.activation_code_storage import ActivationCodeStorage
from src.modules.users.ports.email_change_code_storage import (
    EmailChangeCodeStorage,
    PendingEmailChange,
)


class FakeActivationCodeStorage(ActivationCodeStorage):
    def __init__(self):
        self._activation_codes: dict[str, str] = {}

    def get_activation_code(self, username: str) -> None | str:
        return self._activation_codes.get(username)

    def save_activation_code(self, username: str, code: str) -> None:
        self._activation_codes[username] = code

    def delete_activation_code(self, username: str) -> None:
        self._activation_codes.pop(username, None)


class FakeEmailChangeCodeStorage(EmailChangeCodeStorage):
    def __init__(self):
        self._pending: dict[str, PendingEmailChange] = {}

    def get(self, username: str) -> PendingEmailChange | None:
        return self._pending.get(username)

    def save(self, username: str, code: str, new_email: str) -> None:
        self._pending[username] = PendingEmailChange(code=code, new_email=new_email)

    def delete(self, username: str) -> None:
        self._pending.pop(username, None)
