from uuid import UUID

from src.config import settings
from src.modules.wishlists.domain.exceptions import (
    InvalidWishlistItemName,
    InvalidWishlistName,
    WishlistItemQuantityInvalid,
    WishlistItemsLimitExceeded,
)
from src.modules.wishlists.domain.names import WishlistItemName, WishlistName


def validate_wishlist_name(name: WishlistName) -> None:
    """Apply the configurable upper bound; non-emptiness is a domain invariant."""
    max_length = settings.wishlists_name_max_length
    if len(name) > max_length:
        raise InvalidWishlistName(
            f"Wishlist name must be no more than {max_length} characters long"
        )


def validate_wishlist_item_name(name: WishlistItemName) -> None:
    """Apply the configurable upper bound; non-emptiness is a domain invariant."""
    max_length = settings.wishlists_item_name_max_length
    if len(name) > max_length:
        raise InvalidWishlistItemName(
            f"Wishlist item name must be no more than {max_length} characters long"
        )


def validate_item_quantity(quantity: int) -> None:
    """Apply the configurable upper bound; positivity is a domain invariant."""
    max_quantity = settings.wishlists_item_quantity_max
    if quantity > max_quantity:
        raise WishlistItemQuantityInvalid(
            f"Wishlist item quantity must not exceed {max_quantity}"
        )


def validate_items_count(wishlist_uuid: UUID, items_count: int) -> None:
    """Reject adding an item once the wishlist holds the configured maximum."""
    max_count = settings.wishlists_items_max_count
    if items_count >= max_count:
        raise WishlistItemsLimitExceeded(wishlist_uuid, max_count)
