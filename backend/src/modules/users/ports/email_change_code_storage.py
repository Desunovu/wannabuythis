from dataclasses import dataclass
from typing import Protocol


@dataclass(frozen=True)
class PendingEmailChange:
    code: str
    new_email: str


class EmailChangeCodeStorage(Protocol):
    def get(self, username: str) -> PendingEmailChange | None: ...

    def save(self, username: str, code: str, new_email: str) -> None: ...

    def delete(self, username: str) -> None: ...
