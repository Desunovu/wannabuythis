from src.modules.users.application.password_manager import PasswordManager
from src.modules.users.application.verification_codes import (
    generate_verification_code,
)
from src.modules.users.domain.model import User
from src.modules.users.ports.activation_code_storage import ActivationCodeStorage
from src.modules.users.ports.notificator import Notificator


def send_new_activation_code(
    user: User,
    activation_code_storage: ActivationCodeStorage,
    notificator: Notificator,
):
    activation_code = generate_verification_code()
    activation_code_storage.save_activation_code(
        username=user.username, code=activation_code
    )
    notificator.send_notification(
        email=user.email,
        subject="WannaBuyThis Account activation",
        message=f"Activation code: {activation_code}",
    )


def change_user_password(
    user: User, password_manager: PasswordManager, new_password: str
):
    password_manager.assert_password_valid(
        new_password, user_inputs=[user.username, user.email]
    )
    new_password_hash = password_manager.hash_password(new_password)
    user.change_password_hash(new_password_hash)
