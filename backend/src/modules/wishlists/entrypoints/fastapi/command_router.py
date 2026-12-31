from uuid import UUID

from dishka.integrations.fastapi import FromDishka, inject_sync
from fastapi import APIRouter
from starlette.requests import Request
from starlette.status import HTTP_200_OK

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
from src.modules.wishlists.entrypoints.fastapi.dependencies import (
    CurrentUsernameDependency,
    WishlistOwnerDependency,
)
from src.modules.wishlists.entrypoints.fastapi.schemas import (
    AddWishlistItemRequest,
    ChangeWishlistNameRequest,
    ChangeWishlistVisibilityRequest,
    CreateWishlistRequest,
    RemoveWishlistItemRequest,
    SetWishlistItemStatusRequest,
)
from src.shared.application.mediator import Mediator
from src.shared.infrastructure.fastapi.limiter import limiter

wishlists_command_router = APIRouter(prefix="/wishlists", tags=["wishlist_commands"])


@wishlists_command_router.post("/create", status_code=HTTP_200_OK)
@limiter.limit("10/minute")
@inject_sync
def create_wishlist(
    request: Request,
    wishlist_data: CreateWishlistRequest,
    current_username: CurrentUsernameDependency,
    mediator: FromDishka[Mediator],
):
    mediator.handle(
        CreateWishlist(
            owner_username=current_username,
            name=wishlist_data.wishlist_name,
            is_public=wishlist_data.is_public,
        )
    )


@wishlists_command_router.post("/change-name/{wishlist_uuid}", status_code=HTTP_200_OK)
@limiter.limit("20/minute")
@inject_sync
def change_wishlist_name(
    request: Request,
    wishlist_uuid: UUID,
    wishlist_data: ChangeWishlistNameRequest,
    _wishlist_owner: WishlistOwnerDependency,
    mediator: FromDishka[Mediator],
):
    mediator.handle(
        ChangeWishlistName(uuid=wishlist_uuid, new_name=wishlist_data.new_name)
    )


@wishlists_command_router.post("/archive/{wishlist_uuid}", status_code=HTTP_200_OK)
@limiter.limit("20/minute")
@inject_sync
def archive_wishlist(
    request: Request,
    wishlist_uuid: UUID,
    _wishlist_owner: WishlistOwnerDependency,
    mediator: FromDishka[Mediator],
):
    mediator.handle(ArchiveWishlist(uuid=wishlist_uuid))


@wishlists_command_router.post("/unarchive/{wishlist_uuid}", status_code=HTTP_200_OK)
@limiter.limit("20/minute")
@inject_sync
def unarchive_wishlist(
    request: Request,
    wishlist_uuid: UUID,
    _wishlist_owner: WishlistOwnerDependency,
    mediator: FromDishka[Mediator],
):
    mediator.handle(UnarchiveWishlist(uuid=wishlist_uuid))


@wishlists_command_router.post(
    "/set-visibility/{wishlist_uuid}", status_code=HTTP_200_OK
)
@limiter.limit("20/minute")
@inject_sync
def set_wishlist_visibility(
    request: Request,
    wishlist_uuid: UUID,
    wishlist_data: ChangeWishlistVisibilityRequest,
    _wishlist_owner: WishlistOwnerDependency,
    mediator: FromDishka[Mediator],
):
    mediator.handle(
        ChangeWishlistVisibility(uuid=wishlist_uuid, is_public=wishlist_data.is_public)
    )


@wishlists_command_router.post("/add-item/{wishlist_uuid}", status_code=HTTP_200_OK)
@limiter.limit("60/minute")
@inject_sync
def add_wishlist_item(
    request: Request,
    wishlist_uuid: UUID,
    item_data: AddWishlistItemRequest,
    _wishlist_owner: WishlistOwnerDependency,
    mediator: FromDishka[Mediator],
):
    mediator.handle(
        AddWishlistItem(wishlist_uuid=wishlist_uuid, **item_data.model_dump())
    )


@wishlists_command_router.post("/remove-item/{wishlist_uuid}")
@limiter.limit("60/minute")
@inject_sync
def remove_wishlist_item(
    request: Request,
    wishlist_uuid: UUID,
    item_data: RemoveWishlistItemRequest,
    _wishlist_owner: WishlistOwnerDependency,
    mediator: FromDishka[Mediator],
):
    mediator.handle(
        RemoveWishlistItem(wishlist_uuid=wishlist_uuid, item_uuid=item_data.item_uuid)
    )


@wishlists_command_router.post("/mark-item-as-purchased/{wishlist_uuid}")
@limiter.limit("120/minute")
@inject_sync
def mark_item_as_purchased(
    request: Request,
    wishlist_uuid: UUID,
    item_data: SetWishlistItemStatusRequest,
    _wishlist_owner: WishlistOwnerDependency,
    mediator: FromDishka[Mediator],
):
    mediator.handle(
        MarkWishlistItemAsPurchased(
            wishlist_uuid=wishlist_uuid,
            item_uuid=item_data.item_uuid,
        )
    )


@wishlists_command_router.post("/mark-item-as-not-purchased/{wishlist_uuid}")
@limiter.limit("120/minute")
@inject_sync
def mark_item_as_not_purchased(
    request: Request,
    wishlist_uuid: UUID,
    item_data: SetWishlistItemStatusRequest,
    _wishlist_owner: WishlistOwnerDependency,
    mediator: FromDishka[Mediator],
):
    mediator.handle(
        MarkWishlistItemAsNotPurchased(
            wishlist_uuid=wishlist_uuid,
            item_uuid=item_data.item_uuid,
        )
    )
