from dishka import FromDishka

from src.modules.users.application.handler_utils import send_new_activation_token
from src.modules.users.domain.events import (
    EmailChanged,
    PasswordChanged,
    UserActivated,
    UserCreated,
    UserDeactivated,
)
from src.modules.users.ports.activation_token_storage import (
    ActivationTokenStorage,
)
from src.modules.users.ports.notificator import Notificator
from src.modules.users.ports.user_repository import UserRepository
from src.shared.application.uow import UnitOfWork
from src.shared.domain.events import DomainEvent


def handle_user_created(
    event: UserCreated,
    uow: FromDishka[UnitOfWork],
    user_repository: FromDishka[UserRepository],
    notificator: FromDishka[Notificator],
    activation_token_storage: FromDishka[ActivationTokenStorage],
):
    with uow:
        user = user_repository.get_readonly(event.username)
    if not user.is_active:
        send_new_activation_token(
            user=user,
            activation_token_storage=activation_token_storage,
            notificator=notificator,
        )


USER_EVENT_HANDLERS: dict[type[DomainEvent], list[callable]] = {
    UserCreated: [handle_user_created],
    PasswordChanged: [],
    EmailChanged: [],
    UserActivated: [],
    UserDeactivated: [],
}
