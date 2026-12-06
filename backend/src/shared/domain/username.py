from typing import Self

from src.shared.exceptions import InvalidUsername


def normalize_username(value: str) -> str:
    """The canonical lookup form of a username."""
    return value.strip().casefold()


class Username(str):
    """Canonical, validated username."""

    __slots__: tuple[str, ...] = ()

    def __new__(cls, value: object) -> Self:
        if not isinstance(value, str):
            raise InvalidUsername("Name must be a string")

        canonical = normalize_username(value)

        if not canonical:
            raise InvalidUsername("Name must not be empty.")

        if not canonical.isalnum():
            raise InvalidUsername("Name can only contain alphanumeric characters.")

        if not any(character.isalpha() for character in canonical):
            raise InvalidUsername("Name must contain at least one letter.")

        return super().__new__(cls, canonical)
