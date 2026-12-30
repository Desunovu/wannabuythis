import enum
from dataclasses import dataclass, field
from datetime import UTC, datetime
from uuid import UUID

from src.modules.wishlists.domain.events import (
    WishlistArchived,
    WishlistCreated,
    WishlistItemAdded,
    WishlistItemMarkedAsNotPurchased,
    WishlistItemMarkedAsPurchased,
    WishlistItemRemoved,
    WishlistNameChanged,
    WishlistUnarchived,
    WishlistVisibilityChanged,
)
from src.modules.wishlists.domain.exceptions import (
    WishlistAlreadyArchived,
    WishlistItemAlreadyPurchased,
    WishlistItemBelongsToAnotherWishlist,
    WishlistItemNotFound,
    WishlistItemNotPurchased,
    WishlistItemQuantityInvalid,
    WishlistNotArchived,
)
from src.modules.wishlists.domain.names import WishlistItemName, WishlistName
from src.shared.domain.aggregates import AggregateRoot
from src.shared.domain.entities import Entity
from src.shared.domain.username import Username


class MeasurementUnit(str, enum.Enum):
    PIECE = "piece"
    METER = "meter"
    KILOGRAM = "kg."


class Priority(int, enum.Enum):
    LOW = 1
    MEDIUM = 2
    HIGH = 3


@dataclass(kw_only=True)
class WishlistItem(Entity):
    uuid: UUID
    wishlist_uuid: UUID
    name: WishlistItemName
    quantity: int
    measurement_unit: MeasurementUnit
    priority: Priority
    is_purchased: bool = field(default=False)
    created_at: datetime = field(default_factory=lambda: datetime.now(UTC))

    def __post_init__(self):
        self.name = WishlistItemName(self.name)
        if self.quantity <= 0:
            raise WishlistItemQuantityInvalid("Wishlist item quantity must be positive")


@dataclass(kw_only=True, unsafe_hash=True)
class Wishlist(AggregateRoot):
    uuid: UUID
    owner_username: Username
    name: WishlistName
    items: list[WishlistItem] = field(default_factory=list, compare=False)
    is_archived: bool = field(default=False)
    is_public: bool = field(default=False)
    created_at: datetime = field(default_factory=lambda: datetime.now(UTC))

    def __post_init__(self):
        self.owner_username = Username(self.owner_username)
        self.name = WishlistName(self.name)
        self._add_event(WishlistCreated(uuid=self.uuid, name=self.name))

    def change_name(self, name: str):
        self.name = WishlistName(name)
        self._add_event(WishlistNameChanged(self.uuid, self.name))

    def change_visibility(self, is_public: bool):
        if self.is_archived:
            raise WishlistAlreadyArchived(self.uuid)
        self.is_public = is_public
        self._add_event(WishlistVisibilityChanged(self.uuid, self.is_public))

    def archive(self):
        if self.is_archived:
            raise WishlistAlreadyArchived(self.uuid)
        self.is_archived = True
        self.is_public = False
        self._add_event(WishlistArchived(self.uuid))

    def unarchive(self):
        if not self.is_archived:
            raise WishlistNotArchived(self.uuid)
        self.is_archived = False
        self._add_event(WishlistUnarchived(self.uuid))

    def add_item(self, item: WishlistItem):
        if item.wishlist_uuid != self.uuid:
            raise WishlistItemBelongsToAnotherWishlist(item.uuid, self.uuid)
        self.items.append(item)
        self._add_event(
            WishlistItemAdded(
                item_uuid=item.uuid,
                wishlist_uuid=self.uuid,
                name=item.name,
                quantity=item.quantity,
                measurement_unit=item.measurement_unit.name,
                priority=item.priority.value,
            )
        )

    def __find_item(self, item_uuid: UUID):
        try:
            return next(item for item in self.items if item.uuid == item_uuid)
        except StopIteration:
            raise WishlistItemNotFound(item_uuid)

    def remove_item(self, item_uuid: UUID):
        item = self.__find_item(item_uuid)
        self.items.remove(item)
        self._add_event(
            WishlistItemRemoved(item_uuid=item_uuid, wishlist_uuid=self.uuid)
        )

    def mark_item_as_purchased(self, item_uuid: UUID):
        item = self.__find_item(item_uuid)
        if item.is_purchased:
            raise WishlistItemAlreadyPurchased(item.uuid)
        item.is_purchased = True
        self._add_event(
            WishlistItemMarkedAsPurchased(item_uuid=item_uuid, wishlist_uuid=self.uuid)
        )

    def mark_item_as_not_purchased(self, item_uuid: UUID):
        item = self.__find_item(item_uuid)
        if not item.is_purchased:
            raise WishlistItemNotPurchased(item.uuid)
        item.is_purchased = False
        self._add_event(
            WishlistItemMarkedAsNotPurchased(
                item_uuid=item_uuid, wishlist_uuid=self.uuid
            )
        )
