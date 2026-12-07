import datetime

from sqlalchemy import DateTime, String, TypeDecorator, event
from sqlalchemy.orm import registry

from src.shared.domain.username import Username, normalize_username

mapper_registry = registry()


class UTCDateTime(TypeDecorator[datetime.datetime]):
    """Store datetimes as UTC and restore tzinfo dropped by some backends (SQLite)."""

    impl = DateTime(timezone=True)
    cache_ok = True

    def process_bind_param(self, value, dialect):
        if value is None:
            return None
        if value.tzinfo is None:
            return value.replace(tzinfo=datetime.UTC)
        return value.astimezone(datetime.UTC)

    def process_result_value(self, value, dialect):
        if value is None:
            return None
        if value.tzinfo is None:
            return value.replace(tzinfo=datetime.UTC)
        return value.astimezone(datetime.UTC)


class UsernameType(TypeDecorator[str]):
    """Store usernames as plain strings and restore the value object on load."""

    impl = String
    cache_ok = True

    def process_bind_param(self, value, dialect):
        if value is None:
            return None
        return normalize_username(str(value))

    def process_result_value(self, value, dialect):
        if value is None:
            return None
        return Username(value)


def add_events_field_listener(aggregate):
    @event.listens_for(aggregate, "load")
    def add_events_field(target, context):
        target.events = []
