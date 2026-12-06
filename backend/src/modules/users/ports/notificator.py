from typing import Protocol


class Notificator(Protocol):
    def send_notification(self, email: str, subject: str, message: str) -> None: ...
