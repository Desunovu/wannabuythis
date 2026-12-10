import datetime

from dishka import FromDishka

from src.config import settings
from src.modules.users.application import handler_utils
from src.modules.users.application.access_tokens import create_access_token
from src.modules.users.application.canonicalization import normalize_email
from src.modules.users.application.dto import TokenPair
from src.modules.users.application.exceptions import CodeVerificationError
from src.modules.users.application.handler_utils import send_new_activation_code
from src.modules.users.application.password_manager import PasswordManager
from src.modules.users.application.refresh_token_service import RefreshTokenService
from src.modules.users.application.validation import validate_username
from src.modules.users.application.verification_codes import (
    generate_verification_code,
)
from src.modules.users.domain.commands import (
    ActivateUser,
    ActivateUserWithCode,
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
    ResendActivationCode,
    RevokeRefreshToken,
)
from src.modules.users.domain.exceptions import UserNotActive, UserNotFound
from src.modules.users.domain.model import User
from src.modules.users.ports.activation_code_storage import ActivationCodeStorage
from src.modules.users.ports.email_change_code_storage import EmailChangeCodeStorage
from src.modules.users.ports.notificator import Notificator
from src.modules.users.ports.refresh_token_store import RefreshTokenStore
from src.shared.application.uow import UnitOfWork
from src.shared.domain.commands import Command
from src.shared.domain.username import Username, normalize_username
from src.shared.exceptions import TokenException


def handle_create_user(
    command: CreateUser,
    uow: FromDishka[UnitOfWork],
    password_manager: FromDishka[PasswordManager],
):
    with uow:
        username = Username(command.username)
        uow.user_repository.assert_user_does_not_exist(username)
        email_normalized = normalize_email(command.email)
        uow.user_repository.assert_email_does_not_exist(email_normalized)
        password_manager.assert_password_valid(
            command.password, user_inputs=[username, email_normalized]
        )
        validate_username(
            username,
            min_length=settings.users_name_min_length,
            max_length=settings.users_name_max_length,
            forbidden_names=settings.users_forbidden_names,
        )

        user = User(
            username=username,
            email=email_normalized,
            password_hash=password_manager.hash_password(command.password),
        )
        uow.user_repository.add(user)

        uow.commit()


def handle_bootstrap_admin(
    command: BootstrapAdmin,
    uow: FromDishka[UnitOfWork],
    password_manager: FromDishka[PasswordManager],
):
    """Create the first superuser; fails if the user already exists."""
    username = Username(command.username)
    email = normalize_email(command.email)

    with uow:
        uow.user_repository.assert_user_does_not_exist(username)
        uow.user_repository.assert_email_does_not_exist(email)
        validate_username(
            username,
            min_length=settings.users_name_min_length,
            max_length=settings.users_name_max_length,
            forbidden_names=settings.users_forbidden_names,
            allow_forbidden_names=True,
        )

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
        uow.user_repository.add(user)
        uow.commit()


def handle_generate_auth_token(
    command: GenerateAuthToken,
    uow: FromDishka[UnitOfWork],
    password_manager: FromDishka[PasswordManager],
    refresh_token_service: FromDishka[RefreshTokenService],
    refresh_token_store: FromDishka[RefreshTokenStore],
):
    with uow:
        user = uow.user_repository.get_active_user(command.username)
        password_manager.assert_passwords_match(command.password, user.password_hash)
        access_token = create_access_token(
            username=user.username,
            token_lifetime=settings.access_token_lifetime,
        )
        issued_refresh_token = refresh_token_service.issue(
            username=user.username,
            lifetime=settings.refresh_token_lifetime,
        )
        refresh_token_store.add(issued_refresh_token.record)
        uow.commit()

    return TokenPair(
        access_token=access_token,
        refresh_token=issued_refresh_token.raw_token,
    )


def handle_refresh_access_token(
    command: RefreshAccessToken,
    uow: FromDishka[UnitOfWork],
    refresh_token_service: FromDishka[RefreshTokenService],
    refresh_token_store: FromDishka[RefreshTokenStore],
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
            user = uow.user_repository.get_active_user(stored_refresh_token.username)
        except (UserNotFound, UserNotActive) as exc:
            raise TokenException("Invalid refresh token") from exc

        if not refresh_token_store.revoke_if_active(token_hash, revoked_at=now):
            raise TokenException("Invalid refresh token")

        access_token = create_access_token(
            username=user.username,
            token_lifetime=settings.access_token_lifetime,
        )
        issued_refresh_token = refresh_token_service.issue(
            username=user.username,
            lifetime=settings.refresh_token_lifetime,
        )
        refresh_token_store.add(issued_refresh_token.record)
        uow.commit()

    return TokenPair(
        access_token=access_token,
        refresh_token=issued_refresh_token.raw_token,
    )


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
):
    with uow:
        user = uow.user_repository.get(command.username)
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
):
    with uow:
        user = uow.user_repository.get(command.username)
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


def handle_change_user_email(command: ChangeEmail, uow: FromDishka[UnitOfWork]):
    with uow:
        user = uow.user_repository.get(command.username)
        new_email = normalize_email(command.new_email)
        if new_email != user.email:
            uow.user_repository.assert_email_does_not_exist(new_email)
        user.change_email(new_email)
        uow.commit()


def handle_request_email_change(
    command: RequestEmailChange,
    uow: FromDishka[UnitOfWork],
    notificator: FromDishka[Notificator],
    email_change_code_storage: FromDishka[EmailChangeCodeStorage],
):
    with uow:
        user = uow.user_repository.get_readonly(command.username)
        new_email = normalize_email(command.new_email)
        if new_email == user.email:
            return
        uow.user_repository.assert_email_does_not_exist(new_email)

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
):
    username = normalize_username(command.username)
    pending = email_change_code_storage.get(username)
    if pending is None or command.code != pending.code:
        raise CodeVerificationError

    with uow:
        user = uow.user_repository.get(username)
        if pending.new_email != user.email:
            uow.user_repository.assert_email_does_not_exist(pending.new_email)
        user.change_email(pending.new_email)
        uow.commit()

    email_change_code_storage.delete(username=username)


def handle_activate_user(command: ActivateUser, uow: FromDishka[UnitOfWork]):
    with uow:
        user = uow.user_repository.get(command.username)
        user.activate()
        uow.commit()


def handle_activate_user_with_code(
    command: ActivateUserWithCode,
    uow: FromDishka[UnitOfWork],
    activation_code_storage: FromDishka[ActivationCodeStorage],
):
    with uow:
        user = uow.user_repository.get(command.username)
        expected_code = activation_code_storage.get_activation_code(
            username=user.username
        )
        if expected_code is None or command.code != expected_code:
            raise CodeVerificationError

        user.activate()
        uow.commit()

        activation_code_storage.delete_activation_code(username=user.username)


def handle_resend_activation_code(
    command: ResendActivationCode,
    uow: FromDishka[UnitOfWork],
    notificator: FromDishka[Notificator],
    activation_code_storage: FromDishka[ActivationCodeStorage],
    password_manager: FromDishka[PasswordManager],
):
    with uow:
        user = uow.user_repository.get_inactive_user(command.username)
    password_manager.assert_passwords_match(command.password, user.password_hash)

    send_new_activation_code(
        user=user,
        activation_code_storage=activation_code_storage,
        notificator=notificator,
    )


def handle_deactivate_user(
    command: DeactivateUser,
    uow: FromDishka[UnitOfWork],
    refresh_token_store: FromDishka[RefreshTokenStore],
):
    with uow:
        user = uow.user_repository.get(command.username)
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
    ActivateUserWithCode: handle_activate_user_with_code,
    ChangePasswordWithoutOldPassword: handle_change_password_without_old_password,
    ChangePasswordWithOldPassword: handle_change_password_with_old_password,
    ChangeEmail: handle_change_user_email,
    RequestEmailChange: handle_request_email_change,
    ConfirmEmailChange: handle_confirm_email_change,
    ActivateUser: handle_activate_user,
    ResendActivationCode: handle_resend_activation_code,
    DeactivateUser: handle_deactivate_user,
}
