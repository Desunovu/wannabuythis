from src.shared.domain.username import Username
from src.shared.exceptions import InvalidUsername


def validate_username(
    username: Username,
    min_length: int,
    max_length: int,
    forbidden_names: set[str],
):
    """Apply configurable username policy on top of the value object's rules."""

    if len(username) < min_length:
        raise InvalidUsername(
            f"Name is too short. Must be at least {min_length} characters long."
        )

    if len(username) > max_length:
        raise InvalidUsername(
            f"Name is too long. Must be no more than {max_length} characters long."
        )

    if username in {name.strip().casefold() for name in forbidden_names}:
        raise InvalidUsername(
            f"The name {username} is forbidden. Please choose a different name."
        )
