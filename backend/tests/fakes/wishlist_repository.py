from collections.abc import Iterable
from uuid import UUID

from src.modules.wishlists.domain.exceptions import WishlistNotFound
from src.modules.wishlists.domain.model import Wishlist
from src.modules.wishlists.ports.wishlist_repository import WishlistRepository
from src.shared.application.uow import UnitOfWork


class FakeWishlistRepository(WishlistRepository):
    """In-memory implementation for unit tests."""

    def __init__(self, uow: UnitOfWork, wishlists: Iterable[Wishlist] = ()):
        super().__init__(uow)
        self._wishlists = {wishlist.uuid: wishlist for wishlist in wishlists}

    def _get(self, uuid: UUID, *, for_update: bool = True) -> Wishlist:
        try:
            return self._wishlists[uuid]
        except KeyError:
            raise WishlistNotFound(uuid=uuid)

    def _list_all(self) -> list[Wishlist]:
        return list(self._wishlists.values())

    def _list_owned_by(self, username: str) -> list[Wishlist]:
        return [
            wishlist
            for wishlist in self._wishlists.values()
            if wishlist.owner_username == username
        ]

    def _add(self, wishlist: Wishlist):
        self._wishlists[wishlist.uuid] = wishlist
