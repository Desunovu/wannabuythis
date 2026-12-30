from src.config import settings
from src.shared.domain.username import Username
from src.shared.exceptions import InvalidUsername


def validate_username(
    username: Username,
    *,
    allow_forbidden_names: bool = False,
):
    """Apply configurable username policy on top of the value object's rules."""

    if len(username) < settings.users_name_min_length:
        raise InvalidUsername(
            "Name is too short. Must be at least "
            f"{settings.users_name_min_length} characters long."
        )

    if len(username) > settings.users_name_max_length:
        raise InvalidUsername(
            "Name is too long. Must be no more than "
            f"{settings.users_name_max_length} characters long."
        )

    if not allow_forbidden_names and username in settings.users_forbidden_names:
        raise InvalidUsername(
            f"The name {username} is forbidden. Please choose a different name."
        )
