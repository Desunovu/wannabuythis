from uuid import UUID

from src.shared.exceptions import (
    ConflictException,
    NotFoundException,
    ValidationException,
)


class WishlistNotFound(NotFoundException):
    def __init__(self, uuid: UUID):
        super().__init__(f"Wishlist '{uuid}' not found")


class WishlistItemNotFound(NotFoundException):
    def __init__(self, uuid: UUID):
        super().__init__(f"Wishlist item '{uuid}' not found")


class InvalidWishlistName(ValidationException):
    def __init__(self, error_message: str = "Wishlist name is invalid"):
        super().__init__(error_message)


class InvalidWishlistItemName(ValidationException):
    def __init__(self, error_message: str = "Wishlist item name is invalid"):
        super().__init__(error_message)


class WishlistItemQuantityInvalid(ValidationException):
    def __init__(self, error_message: str = "Wishlist item quantity is invalid"):
        super().__init__(error_message)


class WishlistItemBelongsToAnotherWishlist(ConflictException):
    def __init__(self, item_uuid: UUID, wishlist_uuid: UUID):
        super().__init__(
            f"Wishlist item '{item_uuid}' does not belong to wishlist '{wishlist_uuid}'"
        )


class WishlistItemsLimitExceeded(ConflictException):
    def __init__(self, uuid: UUID, max_count: int):
        super().__init__(
            f"Wishlist '{uuid}' cannot contain more than {max_count} items"
        )


class WishlistAlreadyArchived(ConflictException):
    def __init__(self, uuid: UUID):
        super().__init__(f"Wishlist '{uuid}' already archived")


class WishlistNotArchived(ConflictException):
    def __init__(self, uuid: UUID):
        super().__init__(f"Wishlist '{uuid}' is not archived")


class WishlistItemAlreadyPurchased(ConflictException):
    def __init__(self, uuid: UUID):
        super().__init__(f"Wishlist item '{uuid}' already purchased")


class WishlistItemNotPurchased(ConflictException):
    def __init__(self, uuid: UUID):
        super().__init__(f"Wishlist item '{uuid}' is not purchased")
