import abc
from uuid import UUID

from src.modules.wishlists.domain.model import Wishlist
from src.shared.ports.repository import BaseRepository


class WishlistRepository(BaseRepository[Wishlist]):
    def _identity(self, item: Wishlist) -> UUID:
        return item.uuid

    @abc.abstractmethod
    def _list_all(self) -> list[Wishlist]: ...
    def list_all(self) -> list[Wishlist]:
        wishlists = self._list_all()
        for wishlist in wishlists:
            self._track(wishlist)
        return wishlists

    @abc.abstractmethod
    def _list_owned_by(self, username: str) -> list[Wishlist]: ...

    def list_owned_by(self, username: str) -> list[Wishlist]:
        wishlists = self._list_owned_by(username)
        for wishlist in wishlists:
            self._track(wishlist)
        return wishlists

    @abc.abstractmethod
    def _get(self, uuid: UUID, *, for_update: bool = True) -> Wishlist: ...

    @abc.abstractmethod
    def _add(self, wishlist: Wishlist): ...
