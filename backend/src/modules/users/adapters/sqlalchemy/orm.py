from sqlalchemy import Boolean, Column, ForeignKey, String, Table, TypeDecorator

from src.modules.users.domain import model as user_domain_model
from src.modules.users.domain.email import Email
from src.shared.infrastructure.sqlalchemy.registry import (
    UsernameType,
    UTCDateTime,
    add_events_field_listener,
    mapper_registry,
)


class EmailType(TypeDecorator[str]):
    """Store emails as plain strings and restore the value object on load."""

    impl = String
    cache_ok = True

    def process_bind_param(self, value, dialect):
        if value is None:
            return None
        return str(Email(value))

    def process_result_value(self, value, dialect):
        if value is None:
            return None
        return Email(value)


users = Table(
    "users",
    mapper_registry.metadata,
    Column("username", UsernameType, primary_key=True),
    Column("email", EmailType, unique=True),
    Column("password_hash", String),
    Column("is_active", Boolean),
    Column("is_superuser", Boolean, default=False),
)

refresh_tokens = Table(
    "refresh_tokens",
    mapper_registry.metadata,
    Column("token_hash", String, primary_key=True),
    Column(
        "username",
        UsernameType,
        ForeignKey("users.username", ondelete="CASCADE"),
        nullable=False,
        index=True,
    ),
    Column("created_at", UTCDateTime, nullable=False),
    Column("expires_at", UTCDateTime, nullable=False),
    Column("revoked_at", UTCDateTime, nullable=True),
)


def map_models() -> None:
    mapper_registry.map_imperatively(user_domain_model.User, users)
    add_events_field_listener(user_domain_model.User)
