from typing import cast
from uuid import uuid4

import pytest

from src.modules.wishlists.domain.exceptions import (
    InvalidWishlistItemName,
    InvalidWishlistName,
    WishlistItemBelongsToAnotherWishlist,
)
from src.modules.wishlists.domain.model import (
    MeasurementUnit,
    Priority,
    Wishlist,
    WishlistItem,
)
from src.modules.wishlists.domain.names import WishlistItemName, WishlistName
from src.shared.domain.username import Username


def _build_wishlist(name: str) -> Wishlist:
    return Wishlist(
        uuid=uuid4(),
        owner_username=Username("testuser"),
        name=cast(WishlistName, name),
    )


def _build_item(name: str) -> WishlistItem:
    return WishlistItem(
        uuid=uuid4(),
        wishlist_uuid=uuid4(),
        name=cast(WishlistItemName, name),
        quantity=1,
        measurement_unit=MeasurementUnit.PIECE,
        priority=Priority.LOW,
    )


def test_wishlist_normalizes_name_on_creation_and_change():
    wishlist = _build_wishlist("  My wishlist  ")
    assert wishlist.name == "My wishlist"

    wishlist.change_name("  Renamed  ")
    assert wishlist.name == "Renamed"


@pytest.mark.parametrize("name", ["", "   "])
def test_wishlist_rejects_empty_name(name):
    with pytest.raises(InvalidWishlistName):
        _build_wishlist(name)


def test_wishlist_change_name_rejects_empty_name():
    wishlist = _build_wishlist("Original")
    with pytest.raises(InvalidWishlistName):
        wishlist.change_name("   ")
    assert wishlist.name == "Original"


def test_wishlist_item_normalizes_name():
    assert _build_item("  Apple  ").name == "Apple"


@pytest.mark.parametrize("name", ["", "   "])
def test_wishlist_item_rejects_empty_name(name):
    with pytest.raises(InvalidWishlistItemName):
        _build_item(name)


def test_wishlist_adds_owned_item():
    wishlist = _build_wishlist("My wishlist")
    item = WishlistItem(
        uuid=uuid4(),
        wishlist_uuid=wishlist.uuid,
        name=WishlistItemName("Apple"),
        quantity=1,
        measurement_unit=MeasurementUnit.PIECE,
        priority=Priority.LOW,
    )

    wishlist.add_item(item)

    assert wishlist.items == [item]


def test_wishlist_rejects_item_from_another_wishlist():
    wishlist = _build_wishlist("My wishlist")
    item = _build_item("Apple")

    with pytest.raises(WishlistItemBelongsToAnotherWishlist):
        wishlist.add_item(item)

    assert wishlist.items == []
