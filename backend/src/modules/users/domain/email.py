from typing import Self

from email_validator import EmailNotValidError, validate_email

from src.modules.users.domain.exceptions import InvalidEmail


class Email(str):
    """Canonical, validated email address."""

    __slots__: tuple[str, ...] = ()

    def __new__(cls, value: object) -> Self:
        if not isinstance(value, str):
            raise InvalidEmail("Email must be a string")

        normalized = value.strip().casefold()
        try:
            validated = validate_email(normalized, check_deliverability=False)
        except EmailNotValidError as exc:
            raise InvalidEmail("Email is invalid") from exc

        return super().__new__(cls, validated.normalized)
