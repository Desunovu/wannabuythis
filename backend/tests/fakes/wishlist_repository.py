from uuid import UUID

from src.modules.wishlists.domain.exceptions import WishlistNotFound
from src.modules.wishlists.domain.model import Wishlist
from src.modules.wishlists.ports.wishlist_repository import WishlistRepository


class FakeWishlistRepository(WishlistRepository):
    """In-memory implementation for unit tests."""

    def __init__(self, wishlists: set[Wishlist]):
        super().__init__()
        self._wishlists = wishlists

    def _get(self, uuid: UUID, *, for_update: bool = True) -> Wishlist:
        try:
            wishlist = next(wl for wl in self._wishlists if wl.uuid == uuid)
        except StopIteration:
            raise WishlistNotFound(uuid=uuid)
        return wishlist

    def _list_all(self) -> list[Wishlist]:
        return list(self._wishlists)

    def _list_owned_by(self, username: str) -> list[Wishlist]:
        return [wl for wl in self._wishlists if wl.owner_username == username]

    def _add(self, wishlist: Wishlist):
        self._wishlists.add(wishlist)
