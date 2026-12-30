import pytest
from pydantic import ValidationError

from src.config import Settings


@pytest.mark.parametrize("field", ["users_name_min_length", "users_name_max_length"])
@pytest.mark.parametrize("value", [0, -1])
def test_settings_reject_non_positive_username_length(field, value):
    with pytest.raises(ValidationError):
        Settings(**{field: value})


def test_settings_reject_inverted_username_length_range():
    with pytest.raises(ValidationError, match="USERS_NAME_MIN_LENGTH"):
        Settings(users_name_min_length=10, users_name_max_length=5)


def test_settings_normalize_forbidden_usernames():
    configured = Settings(users_forbidden_names={" Admin ", "ROOT"})

    assert configured.users_forbidden_names == {"admin", "root"}
