from urllib.parse import urlencode

from src.config import settings
from src.modules.users.application.access_tokens import create_access_token
from src.modules.users.application.dto import TokenPair
from src.modules.users.application.password_manager import PasswordManager
from src.modules.users.application.refresh_token_service import RefreshTokenService
from src.modules.users.application.verification_codes import (
    generate_activation_token,
)
from src.modules.users.domain.model import User
from src.modules.users.ports.activation_token_storage import ActivationTokenStorage
from src.modules.users.ports.notificator import Notificator
from src.modules.users.ports.refresh_token_store import RefreshTokenStore


def build_activation_link(username: str, token: str) -> str:
    query = urlencode({"username": username, "token": token})
    return f"{settings.base_url}/activate?{query}"


def send_new_activation_token(
    user: User,
    activation_token_storage: ActivationTokenStorage,
    notificator: Notificator,
):
    activation_token = generate_activation_token()
    activation_token_storage.save_activation_token(
        username=user.username, token=activation_token
    )
    notificator.send_notification(
        email=user.email,
        subject="WannaBuyThis Account activation",
        message=(
            "Activate your WannaBuyThis account by opening the link below:\n"
            f"{build_activation_link(user.username, activation_token)}\n\n"
            "If you did not create this account, you can ignore this email."
        ),
    )


def issue_token_pair(
    user: User,
    refresh_token_service: RefreshTokenService,
    refresh_token_store: RefreshTokenStore,
) -> TokenPair:
    access_token = create_access_token(
        username=user.username,
        token_lifetime=settings.access_token_lifetime,
    )
    issued_refresh_token = refresh_token_service.issue(
        username=user.username,
        lifetime=settings.refresh_token_lifetime,
    )
    refresh_token_store.add(issued_refresh_token.record)
    return TokenPair(
        access_token=access_token,
        refresh_token=issued_refresh_token.raw_token,
    )


def change_user_password(
    user: User, password_manager: PasswordManager, new_password: str
):
    password_manager.assert_password_valid(
        new_password, user_inputs=[user.username, user.email]
    )
    new_password_hash = password_manager.hash_password(new_password)
    user.change_password_hash(new_password_hash)
