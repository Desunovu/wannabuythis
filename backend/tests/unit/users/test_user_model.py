from typing import cast

import pytest

from src.modules.users.domain.email import Email
from src.modules.users.domain.exceptions import InvalidEmail
from src.modules.users.domain.model import User
from src.shared.domain.username import Username


def _build_user(email: str) -> User:
    return User(
        username=Username("testuser"),
        email=cast(Email, email),
        password_hash="hash",
    )


def test_user_canonicalizes_email_on_creation():
    assert _build_user("  Foo.Bar@Example.COM  ").email == "foo.bar@example.com"


@pytest.mark.parametrize("invalid_email", ["", "   ", "not-an-email", "user@"])
def test_user_rejects_invalid_email(invalid_email):
    with pytest.raises(InvalidEmail):
        _build_user(invalid_email)


def test_user_change_email_validates_and_canonicalizes():
    user = _build_user("test@example.com")

    user.change_email("  New@Example.COM  ")

    assert user.email == "new@example.com"
    with pytest.raises(InvalidEmail):
        user.change_email("not-an-email")
    assert user.email == "new@example.com"
