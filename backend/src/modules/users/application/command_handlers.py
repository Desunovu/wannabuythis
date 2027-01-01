import datetime
import logging
import secrets

from dishka import FromDishka

from src.modules.users.application import handler_utils
from src.modules.users.application.commands import (
    ActivateUser,
    ActivateUserWithToken,
    BootstrapAdmin,
    ChangeEmail,
    ChangePasswordWithOldPassword,
    ChangePasswordWithoutOldPassword,
    ConfirmEmailChange,
    CreateUser,
    DeactivateUser,
    GenerateAuthToken,
    RefreshAccessToken,
    RequestEmailChange,
    ResendActivationToken,
    RevokeRefreshToken,
)
from src.modules.users.application.exceptions import (
    ActivationTokenVerificationError,
    CodeVerificationError,
)
from src.modules.users.application.password_manager import PasswordManager
from src.modules.users.application.refresh_token_service import RefreshTokenService
from src.modules.users.application.validation import validate_username
from src.modules.users.application.verification_codes import (
    generate_verification_code,
)
from src.modules.users.domain.email import Email
from src.modules.users.domain.exceptions import (
    UserActive,
    UserNotActive,
    UserNotFound,
)
from src.modules.users.domain.model import User
from src.modules.users.ports.activation_token_storage import (
    ActivationTokenStorage,
)
from src.modules.users.ports.email_change_code_storage import EmailChangeCodeStorage
from src.modules.users.ports.notificator import Notificator
from src.modules.users.ports.refresh_token_store import RefreshTokenStore
from src.modules.users.ports.user_repository import UserRepository
from src.shared.application.commands import Command
from src.shared.application.uow import UnitOfWork
from src.shared.domain.username import Username, normalize_username
from src.shared.exceptions import TokenException

logger = logging.getLogger(__name__)


def handle_create_user(
    command: CreateUser,
    uow: FromDishka[UnitOfWork],
    password_manager: FromDishka[PasswordManager],
    user_repository: FromDishka[UserRepository],
):
    with uow:
        username = Username(command.username)
        user_repository.assert_user_does_not_exist(username)
        email = Email(command.email)
        user_repository.assert_email_does_not_exist(email)
        password_manager.assert_password_valid(
            command.password, user_inputs=[username, email]
        )
        validate_username(username)

        user = User(
            username=username,
            email=email,
            password_hash=password_manager.hash_password(command.password),
        )
        user_repository.add(user)

        uow.commit()


def handle_bootstrap_admin(
    command: BootstrapAdmin,
    uow: FromDishka[UnitOfWork],
    password_manager: FromDishka[PasswordManager],
    user_repository: FromDishka[UserRepository],
):
    """Create the first superuser; fails if the user already exists."""
    username = Username(command.username)
    email = Email(command.email)

    with uow:
        user_repository.assert_user_does_not_exist(username)
        user_repository.assert_email_does_not_exist(email)
        validate_username(username, allow_forbidden_names=True)

        password_manager.assert_password_valid(
            command.password, user_inputs=[username, email]
        )

        user = User(
            username=username,
            email=email,
            password_hash=password_manager.hash_password(command.password),
            is_active=True,
            is_superuser=True,
        )
        user_repository.add(user)
        uow.commit()


def handle_generate_auth_token(
    command: GenerateAuthToken,
    uow: FromDishka[UnitOfWork],
    password_manager: FromDishka[PasswordManager],
    refresh_token_service: FromDishka[RefreshTokenService],
    refresh_token_store: FromDishka[RefreshTokenStore],
    user_repository: FromDishka[UserRepository],
):
    with uow:
        user = user_repository.get_active_user(command.username)
        password_manager.assert_passwords_match(command.password, user.password_hash)
        token_pair = handler_utils.issue_token_pair(
            user=user,
            refresh_token_service=refresh_token_service,
            refresh_token_store=refresh_token_store,
        )
        uow.commit()

    return token_pair


def handle_refresh_access_token(
    command: RefreshAccessToken,
    uow: FromDishka[UnitOfWork],
    refresh_token_service: FromDishka[RefreshTokenService],
    refresh_token_store: FromDishka[RefreshTokenStore],
    user_repository: FromDishka[UserRepository],
):
    with uow:
        now = datetime.datetime.now(datetime.UTC)
        token_hash = refresh_token_service.hash_token(command.refresh_token)
        stored_refresh_token = refresh_token_store.get_by_hash(token_hash)
        if (
            stored_refresh_token is None
            or stored_refresh_token.is_revoked()
            or stored_refresh_token.is_expired(now)
        ):
            raise TokenException("Invalid refresh token")

        try:
            user = user_repository.get_active_user(stored_refresh_token.username)
        except (UserNotFound, UserNotActive) as exc:
            raise TokenException("Invalid refresh token") from exc

        if not refresh_token_store.revoke_if_active(token_hash, revoked_at=now):
            raise TokenException("Invalid refresh token")

        token_pair = handler_utils.issue_token_pair(
            user=user,
            refresh_token_service=refresh_token_service,
            refresh_token_store=refresh_token_store,
        )
        uow.commit()

    return token_pair


def handle_revoke_refresh_token(
    command: RevokeRefreshToken,
    uow: FromDishka[UnitOfWork],
    refresh_token_service: FromDishka[RefreshTokenService],
    refresh_token_store: FromDishka[RefreshTokenStore],
):
    with uow:
        refresh_token_store.revoke(
            token_hash=refresh_token_service.hash_token(command.refresh_token),
            revoked_at=datetime.datetime.now(datetime.UTC),
        )
        uow.commit()


def handle_change_password_without_old_password(
    command: ChangePasswordWithoutOldPassword,
    uow: FromDishka[UnitOfWork],
    password_manager: FromDishka[PasswordManager],
    refresh_token_store: FromDishka[RefreshTokenStore],
    user_repository: FromDishka[UserRepository],
):
    with uow:
        user = user_repository.get(command.username)
        handler_utils.change_user_password(
            user=user,
            password_manager=password_manager,
            new_password=command.new_password,
        )
        refresh_token_store.revoke_all_for_user(
            username=user.username,
            revoked_at=datetime.datetime.now(datetime.UTC),
        )
        uow.commit()


def handle_change_password_with_old_password(
    command: ChangePasswordWithOldPassword,
    uow: FromDishka[UnitOfWork],
    password_manager: FromDishka[PasswordManager],
    refresh_token_store: FromDishka[RefreshTokenStore],
    user_repository: FromDishka[UserRepository],
):
    with uow:
        user = user_repository.get(command.username)
        password_manager.assert_passwords_match(
            command.old_password, user.password_hash
        )
        handler_utils.change_user_password(
            user=user,
            new_password=command.new_password,
            password_manager=password_manager,
        )
        refresh_token_store.revoke_all_for_user(
            username=user.username,
            revoked_at=datetime.datetime.now(datetime.UTC),
        )
        uow.commit()


def handle_change_user_email(
    command: ChangeEmail,
    uow: FromDishka[UnitOfWork],
    user_repository: FromDishka[UserRepository],
):
    with uow:
        user = user_repository.get(command.username)
        new_email = Email(command.new_email)
        if new_email != user.email:
            user_repository.assert_email_does_not_exist(new_email)
        user.change_email(new_email)
        uow.commit()


def handle_request_email_change(
    command: RequestEmailChange,
    uow: FromDishka[UnitOfWork],
    notificator: FromDishka[Notificator],
    email_change_code_storage: FromDishka[EmailChangeCodeStorage],
    user_repository: FromDishka[UserRepository],
):
    with uow:
        user = user_repository.get_readonly(command.username)
        new_email = Email(command.new_email)
        if new_email == user.email:
            return
        user_repository.assert_email_does_not_exist(new_email)

    code = generate_verification_code()
    email_change_code_storage.save(
        username=user.username, code=code, new_email=new_email
    )
    notificator.send_notification(
        email=new_email,
        subject="WannaBuyThis Email change",
        message=f"Confirmation code: {code}",
    )


def handle_confirm_email_change(
    command: ConfirmEmailChange,
    uow: FromDishka[UnitOfWork],
    email_change_code_storage: FromDishka[EmailChangeCodeStorage],
    user_repository: FromDishka[UserRepository],
):
    username = normalize_username(command.username)
    pending = email_change_code_storage.get(username)
    if pending is None or command.code != pending.code:
        raise CodeVerificationError

    pending_email = Email(pending.new_email)
    with uow:
        user = user_repository.get(username)
        if pending_email != user.email:
            user_repository.assert_email_does_not_exist(pending_email)
        user.change_email(pending_email)
        uow.commit()

    email_change_code_storage.delete(username=username)


def handle_activate_user(
    command: ActivateUser,
    uow: FromDishka[UnitOfWork],
    user_repository: FromDishka[UserRepository],
):
    with uow:
        user = user_repository.get(command.username)
        user.activate()
        uow.commit()


def handle_activate_user_with_token(
    command: ActivateUserWithToken,
    uow: FromDishka[UnitOfWork],
    activation_token_storage: FromDishka[ActivationTokenStorage],
    refresh_token_service: FromDishka[RefreshTokenService],
    refresh_token_store: FromDishka[RefreshTokenStore],
    user_repository: FromDishka[UserRepository],
):
    username = normalize_username(command.username)
    expected_token = activation_token_storage.get_activation_token(username)
    if expected_token is None or not secrets.compare_digest(
        command.token, expected_token
    ):
        raise ActivationTokenVerificationError

    with uow:
        user = user_repository.get(username)
        user.activate()
        token_pair = handler_utils.issue_token_pair(
            user=user,
            refresh_token_service=refresh_token_service,
            refresh_token_store=refresh_token_store,
        )
        uow.commit()

    try:
        activation_token_storage.delete_activation_token(username=user.username)
    except Exception:
        logger.exception(
            f"Failed to delete activation token for {user.username} after activation"
        )
    return token_pair


def handle_resend_activation_token(
    command: ResendActivationToken,
    uow: FromDishka[UnitOfWork],
    notificator: FromDishka[Notificator],
    activation_token_storage: FromDishka[ActivationTokenStorage],
    user_repository: FromDishka[UserRepository],
):
    username = normalize_username(command.username)
    with uow:
        try:
            user = user_repository.get_inactive_user(username)
        except (UserNotFound, UserActive):
            return

    if not activation_token_storage.try_acquire_resend_cooldown(username):
        return

    handler_utils.send_new_activation_token(
        user=user,
        activation_token_storage=activation_token_storage,
        notificator=notificator,
    )


def handle_deactivate_user(
    command: DeactivateUser,
    uow: FromDishka[UnitOfWork],
    refresh_token_store: FromDishka[RefreshTokenStore],
    user_repository: FromDishka[UserRepository],
):
    with uow:
        user = user_repository.get(command.username)
        user.deactivate()
        refresh_token_store.revoke_all_for_user(
            username=user.username,
            revoked_at=datetime.datetime.now(datetime.UTC),
        )
        uow.commit()


USER_COMMAND_HANDLERS: dict[type[Command], callable] = {
    BootstrapAdmin: handle_bootstrap_admin,
    CreateUser: handle_create_user,
    GenerateAuthToken: handle_generate_auth_token,
    RefreshAccessToken: handle_refresh_access_token,
    RevokeRefreshToken: handle_revoke_refresh_token,
    ActivateUserWithToken: handle_activate_user_with_token,
    ChangePasswordWithoutOldPassword: handle_change_password_without_old_password,
    ChangePasswordWithOldPassword: handle_change_password_with_old_password,
    ChangeEmail: handle_change_user_email,
    RequestEmailChange: handle_request_email_change,
    ConfirmEmailChange: handle_confirm_email_change,
    ActivateUser: handle_activate_user,
    ResendActivationToken: handle_resend_activation_token,
    DeactivateUser: handle_deactivate_user,
}
