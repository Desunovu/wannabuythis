from uuid import uuid4

from dishka import FromDishka

from src.modules.wishlists.application.commands import (
    AddWishlistItem,
    ArchiveWishlist,
    ChangeWishlistName,
    ChangeWishlistVisibility,
    CreateWishlist,
    MarkWishlistItemAsNotPurchased,
    MarkWishlistItemAsPurchased,
    RemoveWishlistItem,
    UnarchiveWishlist,
)
from src.modules.wishlists.application.validation import (
    validate_item_quantity,
    validate_items_count,
    validate_wishlist_item_name,
    validate_wishlist_name,
)
from src.modules.wishlists.domain.model import (
    MeasurementUnit,
    Priority,
    Wishlist,
    WishlistItem,
)
from src.modules.wishlists.domain.names import WishlistItemName, WishlistName
from src.modules.wishlists.ports.owner_repository import OwnerRepository
from src.modules.wishlists.ports.wishlist_repository import WishlistRepository
from src.shared.application.commands import Command
from src.shared.application.uow import UnitOfWork


def handle_create_wishlist(
    command: CreateWishlist,
    uow: FromDishka[UnitOfWork],
    wishlist_repository: FromDishka[WishlistRepository],
    owner_repository: FromDishka[OwnerRepository],
):
    name = WishlistName(command.name)
    validate_wishlist_name(name)

    with uow:
        owner = owner_repository.get_readonly(command.owner_username)
        wishlist = Wishlist(
            uuid=uuid4(),
            owner_username=owner.username,
            name=name,
            items=[],
            is_public=command.is_public,
        )
        wishlist_repository.add(wishlist)
        uow.commit()


def handle_change_wishlist_name(
    command: ChangeWishlistName,
    uow: FromDishka[UnitOfWork],
    wishlist_repository: FromDishka[WishlistRepository],
):
    new_name = WishlistName(command.new_name)
    validate_wishlist_name(new_name)

    with uow:
        wishlist = wishlist_repository.get(command.uuid)
        wishlist.change_name(new_name)
        uow.commit()


def handle_add_wishlist_item(
    command: AddWishlistItem,
    uow: FromDishka[UnitOfWork],
    wishlist_repository: FromDishka[WishlistRepository],
):
    name = WishlistItemName(command.name)
    validate_wishlist_item_name(name)
    validate_item_quantity(command.quantity)

    with uow:
        wishlist = wishlist_repository.get(command.wishlist_uuid)
        validate_items_count(wishlist.uuid, len(wishlist.items))
        item = WishlistItem(
            uuid=uuid4(),
            wishlist_uuid=wishlist.uuid,
            name=name,
            quantity=command.quantity,
            measurement_unit=MeasurementUnit(command.measurement_unit),
            priority=Priority(command.priority),
        )
        wishlist.add_item(item)
        uow.commit()


def handle_remove_wishlist_item(
    command: RemoveWishlistItem,
    uow: FromDishka[UnitOfWork],
    wishlist_repository: FromDishka[WishlistRepository],
):
    with uow:
        wishlist = wishlist_repository.get(command.wishlist_uuid)
        wishlist.remove_item(command.item_uuid)
        uow.commit()


def handle_mark_wishlist_item_as_purchased(
    command: MarkWishlistItemAsPurchased,
    uow: FromDishka[UnitOfWork],
    wishlist_repository: FromDishka[WishlistRepository],
):
    with uow:
        wishlist = wishlist_repository.get(command.wishlist_uuid)
        wishlist.mark_item_as_purchased(item_uuid=command.item_uuid)
        uow.commit()


def handle_mark_wishlist_item_as_not_purchased(
    command: MarkWishlistItemAsNotPurchased,
    uow: FromDishka[UnitOfWork],
    wishlist_repository: FromDishka[WishlistRepository],
):
    with uow:
        wishlist = wishlist_repository.get(command.wishlist_uuid)
        wishlist.mark_item_as_not_purchased(item_uuid=command.item_uuid)
        uow.commit()


def handle_archive_wishlist(
    command: ArchiveWishlist,
    uow: FromDishka[UnitOfWork],
    wishlist_repository: FromDishka[WishlistRepository],
):
    with uow:
        wishlist = wishlist_repository.get(command.uuid)
        wishlist.archive()
        uow.commit()


def handle_unarchive_wishlist(
    command: UnarchiveWishlist,
    uow: FromDishka[UnitOfWork],
    wishlist_repository: FromDishka[WishlistRepository],
):
    with uow:
        wishlist = wishlist_repository.get(command.uuid)
        wishlist.unarchive()
        uow.commit()


def handle_change_wishlist_visibility(
    command: ChangeWishlistVisibility,
    uow: FromDishka[UnitOfWork],
    wishlist_repository: FromDishka[WishlistRepository],
):
    with uow:
        wishlist = wishlist_repository.get(command.uuid)
        wishlist.change_visibility(command.is_public)
        uow.commit()


WISHLIST_COMMAND_HANDLERS: dict[type[Command], callable] = {
    CreateWishlist: handle_create_wishlist,
    ChangeWishlistName: handle_change_wishlist_name,
    AddWishlistItem: handle_add_wishlist_item,
    RemoveWishlistItem: handle_remove_wishlist_item,
    MarkWishlistItemAsPurchased: handle_mark_wishlist_item_as_purchased,
    MarkWishlistItemAsNotPurchased: handle_mark_wishlist_item_as_not_purchased,
    ArchiveWishlist: handle_archive_wishlist,
    UnarchiveWishlist: handle_unarchive_wishlist,
    ChangeWishlistVisibility: handle_change_wishlist_visibility,
}
