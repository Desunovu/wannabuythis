import logging

from src.modules.users.domain.events import UserCreated


class TestUserCreated:
    def test_email_confirmation_sent(self, caplog, mediator, uow, deactivated_user):
        caplog.set_level(logging.INFO)
        uow.user_repository.add(deactivated_user)
        mediator.handle(
            UserCreated(
                username=deactivated_user.username, email=deactivated_user.email
            )
        )
        assert deactivated_user.email in caplog.text
