import logging

from src.shared.utils.notifications.notificator import Notificator

logger = logging.getLogger(__name__)


class FakeEmailNotificator(Notificator):
    """Test/development double that logs emails instead of sending them."""

    def send_notification(self, email: str, subject: str, message: str) -> None:
        logger.info(
            "Fake email notificator: %s, %s, %s",
            email,
            subject,
            message,
        )
