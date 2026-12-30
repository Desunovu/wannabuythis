from sqlalchemy import (
    Boolean,
    Column,
    Enum,
    ForeignKey,
    Integer,
    String,
    Table,
    TypeDecorator,
    Uuid,
)
from sqlalchemy.orm import relationship

from src.modules.wishlists.domain import model as wishlist_domain_model
from src.modules.wishlists.domain.names import WishlistItemName, WishlistName
from src.shared.infrastructure.sqlalchemy.registry import (
    UsernameType,
    UTCDateTime,
    add_events_field_listener,
    mapper_registry,
)


class WishlistNameType(TypeDecorator[str]):
    """Store wishlist names as plain strings and restore the value object on load."""

    impl = String
    cache_ok = True

    def process_bind_param(self, value, dialect):
        if value is None:
            return None
        return str(WishlistName(value))

    def process_result_value(self, value, dialect):
        if value is None:
            return None
        return WishlistName(value)


class WishlistItemNameType(TypeDecorator[str]):
    """Store item names as plain strings and restore the value object on load."""

    impl = String
    cache_ok = True

    def process_bind_param(self, value, dialect):
        if value is None:
            return None
        return str(WishlistItemName(value))

    def process_result_value(self, value, dialect):
        if value is None:
            return None
        return WishlistItemName(value)


wishlists = Table(
    "wishlists",
    mapper_registry.metadata,
    Column("uuid", Uuid, primary_key=True),
    Column(
        "owner_username",
        UsernameType,
        ForeignKey("users.username", ondelete="CASCADE"),
        nullable=False,
    ),
    Column("name", WishlistNameType, nullable=False),
    Column("is_archived", Boolean, nullable=False),
    Column("is_public", Boolean, nullable=False),
    Column("created_at", UTCDateTime, nullable=False),
)

wishlist_items = Table(
    "wishlist_items",
    mapper_registry.metadata,
    Column("uuid", Uuid, primary_key=True),
    Column(
        "wishlist_uuid",
        Uuid,
        ForeignKey("wishlists.uuid", ondelete="CASCADE"),
        nullable=False,
        index=True,
    ),
    Column("name", WishlistItemNameType, nullable=False),
    Column("quantity", Integer, nullable=False),
    Column(
        "measurement_unit",
        Enum(wishlist_domain_model.MeasurementUnit),
        nullable=False,
    ),
    Column("priority", Enum(wishlist_domain_model.Priority), nullable=False),
    Column("is_purchased", Boolean, nullable=False),
    Column("created_at", UTCDateTime, nullable=False),
)


def map_models() -> None:
    mapper_registry.map_imperatively(
        wishlist_domain_model.Wishlist,
        wishlists,
        properties={
            "items": relationship(
                wishlist_domain_model.WishlistItem,
                order_by=(wishlist_items.c.created_at, wishlist_items.c.uuid),
                lazy="raise",
                cascade="all, delete-orphan",
            )
        },
    )
    mapper_registry.map_imperatively(wishlist_domain_model.WishlistItem, wishlist_items)
    add_events_field_listener(wishlist_domain_model.Wishlist)
