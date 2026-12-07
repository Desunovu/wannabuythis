from sqlalchemy import Boolean, Column, ForeignKey, String, Table

from src.modules.users.domain import model as user_domain_model
from src.shared.infrastructure.sqlalchemy.registry import (
    UsernameType,
    UTCDateTime,
    add_events_field_listener,
    mapper_registry,
)

users = Table(
    "users",
    mapper_registry.metadata,
    Column("username", UsernameType, primary_key=True),
    Column("email", String, unique=True),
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
