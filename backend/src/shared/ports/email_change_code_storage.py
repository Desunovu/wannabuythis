import abc
from dataclasses import dataclass


@dataclass(frozen=True)
class PendingEmailChange:
    code: str
    new_email: str


class EmailChangeCodeStorage(abc.ABC):
    @abc.abstractmethod
    def get(self, username: str) -> PendingEmailChange | None:
        pass

    @abc.abstractmethod
    def save(self, username: str, code: str, new_email: str) -> None:
        pass

    @abc.abstractmethod
    def delete(self, username: str) -> None:
        pass
