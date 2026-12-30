from typing import Self

from src.modules.wishlists.domain.exceptions import (
    InvalidWishlistItemName,
    InvalidWishlistName,
)


class WishlistName(str):
    """Trimmed, non-empty wishlist name."""

    __slots__: tuple[str, ...] = ()

    def __new__(cls, value: object) -> Self:
        if not isinstance(value, str):
            raise InvalidWishlistName("Wishlist name must be a string")
        name = value.strip()
        if not name:
            raise InvalidWishlistName("Wishlist name must not be empty")
        return super().__new__(cls, name)


class WishlistItemName(str):
    """Trimmed, non-empty wishlist item name."""

    __slots__: tuple[str, ...] = ()

    def __new__(cls, value: object) -> Self:
        if not isinstance(value, str):
            raise InvalidWishlistItemName("Wishlist item name must be a string")
        name = value.strip()
        if not name:
            raise InvalidWishlistItemName("Wishlist item name must not be empty")
        return super().__new__(cls, name)
