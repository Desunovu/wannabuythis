from dataclasses import dataclass
from uuid import UUID

from src.shared.application.commands import Command


@dataclass(frozen=True)
class CreateWishlist(Command):
    owner_username: str
    name: str
    is_public: bool


@dataclass(frozen=True)
class ChangeWishlistName(Command):
    uuid: UUID
    new_name: str


@dataclass(frozen=True)
class ArchiveWishlist(Command):
    uuid: UUID


@dataclass(frozen=True)
class UnarchiveWishlist(Command):
    uuid: UUID


@dataclass(frozen=True)
class ChangeWishlistVisibility(Command):
    uuid: UUID
    is_public: bool


@dataclass(frozen=True)
class AddWishlistItem(Command):
    wishlist_uuid: UUID
    name: str
    quantity: int
    measurement_unit: str
    priority: int


@dataclass(frozen=True)
class RemoveWishlistItem(Command):
    wishlist_uuid: UUID
    item_uuid: UUID


@dataclass(frozen=True)
class MarkWishlistItemAsPurchased(Command):
    wishlist_uuid: UUID
    item_uuid: UUID


@dataclass(frozen=True)
class MarkWishlistItemAsNotPurchased(Command):
    wishlist_uuid: UUID
    item_uuid: UUID
