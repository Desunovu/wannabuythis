from typing import Protocol

from src.shared.domain.username import Username


class Owner(Protocol):
    username: Username


class OwnerRepository(Protocol):
    """The wishlists module's view of a wishlist owner.
    Wired to the users module's repository in the composition root."""

    def get_readonly(self, username: str) -> Owner: ...
