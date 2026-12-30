from dataclasses import dataclass
from uuid import UUID

from src.modules.wishlists.domain.names import WishlistItemName, WishlistName
from src.shared.domain.events import DomainEvent


@dataclass
class WishlistCreated(DomainEvent):
    uuid: UUID
    name: WishlistName


@dataclass
class WishlistNameChanged(DomainEvent):
    uuid: UUID
    name: WishlistName


@dataclass
class WishlistArchived(DomainEvent):
    uuid: UUID


@dataclass
class WishlistUnarchived(DomainEvent):
    uuid: UUID


@dataclass
class WishlistVisibilityChanged(DomainEvent):
    uuid: UUID
    is_public: bool


@dataclass
class WishlistItemAdded(DomainEvent):
    item_uuid: UUID
    wishlist_uuid: UUID
    name: WishlistItemName
    quantity: int
    measurement_unit: str
    priority: int


@dataclass
class WishlistItemRemoved(DomainEvent):
    item_uuid: UUID
    wishlist_uuid: UUID


@dataclass
class WishlistItemMarkedAsPurchased(DomainEvent):
    item_uuid: UUID
    wishlist_uuid: UUID


@dataclass
class WishlistItemMarkedAsNotPurchased(DomainEvent):
    item_uuid: UUID
    wishlist_uuid: UUID
