import uuid

import pytest

from src.config import settings
from src.modules.users.domain.exceptions import UserNotFound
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
from src.modules.wishlists.domain.exceptions import (
    InvalidWishlistItemName,
    InvalidWishlistName,
    WishlistAlreadyArchived,
    WishlistItemAlreadyPurchased,
    WishlistItemNotFound,
    WishlistItemNotPurchased,
    WishlistItemQuantityInvalid,
    WishlistItemsLimitExceeded,
    WishlistNotArchived,
    WishlistNotFound,
)
from src.modules.wishlists.domain.model import (
    MeasurementUnit,
    Priority,
    WishlistItem,
)
from src.modules.wishlists.domain.names import WishlistItemName


class TestCreateWishlist:
    def test_create_private_wishlist(
        self, mediator, user_repository, wishlist_repository, user, wishlist_name
    ):
        user_repository.add(user)
        mediator.handle(
            CreateWishlist(
                owner_username=user.username, name=wishlist_name, is_public=False
            )
        )
        assert len(wishlist_repository.list_all()) == 1
        assert wishlist_repository.list_all()[0].is_public is False

    def test_create_public_wishlist(
        self, mediator, user_repository, wishlist_repository, user, wishlist_name
    ):
        user_repository.add(user)
        mediator.handle(
            CreateWishlist(
                owner_username=user.username, name=wishlist_name, is_public=True
            )
        )
        assert wishlist_repository.list_all()[0].is_public is True

    def test_create_wishlist_with_invalid_user(self, mediator, wishlist_name):
        with pytest.raises(UserNotFound):
            mediator.handle(
                CreateWishlist(
                    owner_username="non-existing-user",
                    name=wishlist_name,
                    is_public=False,
                )
            )

    def test_create_wishlist_normalizes_name(
        self, mediator, user_repository, wishlist_repository, user
    ):
        user_repository.add(user)
        mediator.handle(
            CreateWishlist(
                owner_username=user.username,
                name="  Birthday  ",
                is_public=False,
            )
        )
        assert wishlist_repository.list_all()[0].name == "Birthday"

    @pytest.mark.parametrize(
        "name", ["", "   ", "a" * (settings.wishlists_name_max_length + 1)]
    )
    def test_create_wishlist_invalid_name(self, mediator, user_repository, user, name):
        user_repository.add(user)
        with pytest.raises(InvalidWishlistName):
            mediator.handle(
                CreateWishlist(
                    owner_username=user.username,
                    name=name,
                    is_public=False,
                )
            )


class TestChangeWishlistName:
    def test_change_wishlist_name(
        self, mediator, wishlist_repository, wishlist, wishlist_new_name
    ):
        wishlist_repository.add(wishlist)
        mediator.handle(
            ChangeWishlistName(uuid=wishlist.uuid, new_name=wishlist_new_name)
        )
        assert wishlist.name == wishlist_new_name

    def test_change_wishlist_name_non_existing_wishlist(
        self, mediator, wishlist_new_name
    ):
        with pytest.raises(WishlistNotFound):
            mediator.handle(
                ChangeWishlistName(uuid=uuid.uuid4(), new_name=wishlist_new_name)
            )

    def test_change_wishlist_name_normalizes_name(
        self, mediator, wishlist_repository, wishlist
    ):
        wishlist_repository.add(wishlist)
        mediator.handle(ChangeWishlistName(uuid=wishlist.uuid, new_name="  Renamed  "))
        assert wishlist.name == "Renamed"

    @pytest.mark.parametrize(
        "name", ["", "   ", "a" * (settings.wishlists_name_max_length + 1)]
    )
    def test_change_wishlist_name_invalid_name(
        self, mediator, wishlist_repository, wishlist, name
    ):
        wishlist_repository.add(wishlist)
        original_name = wishlist.name
        with pytest.raises(InvalidWishlistName):
            mediator.handle(ChangeWishlistName(uuid=wishlist.uuid, new_name=name))
        assert wishlist.name == original_name


class TestAddWishlistItem:
    def test_add_wishlist_item(self, mediator, wishlist_repository, wishlist):
        wishlist_repository.add(wishlist)
        mediator.handle(
            AddWishlistItem(
                wishlist_uuid=wishlist.uuid,
                name="Apple",
                quantity=3,
                measurement_unit=MeasurementUnit.KILOGRAM,
                priority=Priority.LOW,
            )
        )
        assert len(wishlist.items) == 1

    def test_add_wishlist_item_non_existing_wishlist(self, mediator):
        with pytest.raises(WishlistNotFound):
            mediator.handle(
                AddWishlistItem(
                    wishlist_uuid=uuid.uuid4(),
                    name="Apple",
                    quantity=3,
                    measurement_unit=MeasurementUnit.KILOGRAM,
                    priority=Priority.LOW,
                )
            )

    def test_add_wishlist_item_normalizes_name(
        self, mediator, wishlist_repository, wishlist
    ):
        wishlist_repository.add(wishlist)
        mediator.handle(
            AddWishlistItem(
                wishlist_uuid=wishlist.uuid,
                name="  Apple  ",
                quantity=3,
                measurement_unit=MeasurementUnit.KILOGRAM,
                priority=Priority.LOW,
            )
        )
        assert wishlist.items[0].name == "Apple"

    @pytest.mark.parametrize(
        "name", ["", "   ", "a" * (settings.wishlists_item_name_max_length + 1)]
    )
    def test_add_wishlist_item_invalid_name(
        self, mediator, wishlist_repository, wishlist, name
    ):
        wishlist_repository.add(wishlist)
        with pytest.raises(InvalidWishlistItemName):
            mediator.handle(
                AddWishlistItem(
                    wishlist_uuid=wishlist.uuid,
                    name=name,
                    quantity=3,
                    measurement_unit=MeasurementUnit.KILOGRAM,
                    priority=Priority.LOW,
                )
            )

    @pytest.mark.parametrize(
        "quantity", [0, -1, settings.wishlists_item_quantity_max + 1]
    )
    def test_add_wishlist_item_with_invalid_quantity(
        self, mediator, wishlist_repository, wishlist, quantity
    ):
        wishlist_repository.add(wishlist)
        with pytest.raises(WishlistItemQuantityInvalid):
            mediator.handle(
                AddWishlistItem(
                    wishlist_uuid=wishlist.uuid,
                    name="Apple",
                    quantity=quantity,
                    measurement_unit=MeasurementUnit.KILOGRAM,
                    priority=Priority.LOW,
                )
            )

    def test_add_wishlist_item_below_items_limit(
        self, mediator, wishlist_repository, wishlist
    ):
        self._fill_wishlist(wishlist, settings.wishlists_items_max_count - 1)
        wishlist_repository.add(wishlist)

        mediator.handle(self._add_apple_command(wishlist))

        assert len(wishlist.items) == settings.wishlists_items_max_count

    def test_add_wishlist_item_at_items_limit_rejected(
        self, mediator, wishlist_repository, wishlist
    ):
        self._fill_wishlist(wishlist, settings.wishlists_items_max_count)
        wishlist_repository.add(wishlist)

        with pytest.raises(WishlistItemsLimitExceeded, match=str(wishlist.uuid)):
            mediator.handle(self._add_apple_command(wishlist))

    @staticmethod
    def _fill_wishlist(wishlist, items_count: int) -> None:
        wishlist.items = [
            WishlistItem(
                uuid=uuid.uuid4(),
                wishlist_uuid=wishlist.uuid,
                name=WishlistItemName(f"item {index}"),
                quantity=1,
                measurement_unit=MeasurementUnit.PIECE,
                priority=Priority.LOW,
            )
            for index in range(items_count)
        ]

    @staticmethod
    def _add_apple_command(wishlist) -> AddWishlistItem:
        return AddWishlistItem(
            wishlist_uuid=wishlist.uuid,
            name="Apple",
            quantity=3,
            measurement_unit=MeasurementUnit.KILOGRAM,
            priority=Priority.LOW,
        )


class TestRemoveWishlistItem:
    def test_remove_wishlist_item(
        self, mediator, wishlist_repository, populated_wishlist
    ):
        wishlist_repository.add(populated_wishlist)
        item_to_remove = populated_wishlist.items[0]
        mediator.handle(
            RemoveWishlistItem(
                wishlist_uuid=populated_wishlist.uuid, item_uuid=item_to_remove.uuid
            )
        )
        assert item_to_remove not in populated_wishlist.items

    def test_remove_wishlist_item_non_existing_wishlist(self, mediator, apple_item):
        with pytest.raises(WishlistNotFound):
            mediator.handle(
                RemoveWishlistItem(
                    wishlist_uuid=uuid.uuid4(), item_uuid=apple_item.uuid
                )
            )

    def test_remove_wishlist_item_non_existing_wishlist_item(
        self, populated_wishlist, mediator, wishlist_repository
    ):
        wishlist_repository.add(populated_wishlist)
        with pytest.raises(WishlistItemNotFound):
            mediator.handle(
                RemoveWishlistItem(
                    wishlist_uuid=populated_wishlist.uuid, item_uuid=uuid.uuid4()
                )
            )


class TestMarkWishlistItemAsPurchased:
    def test_mark_wishlist_item_as_purchased(
        self, mediator, wishlist_repository, populated_wishlist, apple_item
    ):
        wishlist_repository.add(populated_wishlist)
        command = MarkWishlistItemAsPurchased(
            wishlist_uuid=populated_wishlist.uuid,
            item_uuid=apple_item.uuid,
        )

        mediator.handle(command)

        assert apple_item.is_purchased is True

    def test_already_purchased_wishlist_item(
        self, mediator, wishlist_repository, populated_wishlist, purchased_banana_item
    ):
        wishlist_repository.add(populated_wishlist)
        command = MarkWishlistItemAsPurchased(
            wishlist_uuid=populated_wishlist.uuid,
            item_uuid=purchased_banana_item.uuid,
        )

        with pytest.raises(WishlistItemAlreadyPurchased):
            mediator.handle(command)

    def test_non_existing_wishlist(self, mediator, apple_item):
        with pytest.raises(WishlistNotFound):
            mediator.handle(
                MarkWishlistItemAsPurchased(
                    wishlist_uuid=uuid.uuid4(),
                    item_uuid=apple_item.uuid,
                )
            )

    def test_non_existing_wishlist_item(
        self, mediator, wishlist_repository, populated_wishlist
    ):
        wishlist_repository.add(populated_wishlist)
        with pytest.raises(WishlistItemNotFound):
            mediator.handle(
                MarkWishlistItemAsPurchased(
                    wishlist_uuid=populated_wishlist.uuid,
                    item_uuid=uuid.uuid4(),
                )
            )


class TestMarkWishlistItemAsNotPurchased:
    def test_mark_wishlist_item_as_not_purchased(
        self, mediator, wishlist_repository, populated_wishlist, purchased_banana_item
    ):
        wishlist_repository.add(populated_wishlist)
        command = MarkWishlistItemAsNotPurchased(
            wishlist_uuid=populated_wishlist.uuid,
            item_uuid=purchased_banana_item.uuid,
        )

        mediator.handle(command)

        assert purchased_banana_item.is_purchased is False

    def test_not_purchased_wishlist_item(
        self, mediator, wishlist_repository, populated_wishlist, apple_item
    ):
        wishlist_repository.add(populated_wishlist)
        command = MarkWishlistItemAsNotPurchased(
            wishlist_uuid=populated_wishlist.uuid,
            item_uuid=apple_item.uuid,
        )

        with pytest.raises(WishlistItemNotPurchased):
            mediator.handle(command)

    def test_non_existing_wishlist(self, mediator, apple_item):
        with pytest.raises(WishlistNotFound):
            mediator.handle(
                MarkWishlistItemAsNotPurchased(
                    wishlist_uuid=uuid.uuid4(),
                    item_uuid=apple_item.uuid,
                )
            )

    def test_non_existing_wishlist_item(
        self, mediator, wishlist_repository, populated_wishlist
    ):
        wishlist_repository.add(populated_wishlist)
        command = MarkWishlistItemAsNotPurchased(
            wishlist_uuid=populated_wishlist.uuid,
            item_uuid=uuid.uuid4(),
        )

        with pytest.raises(WishlistItemNotFound):
            mediator.handle(command)


class TestArchiveWishlist:
    def test_archive_wishlist(self, mediator, wishlist_repository, wishlist):
        wishlist_repository.add(wishlist)
        mediator.handle(ArchiveWishlist(uuid=wishlist.uuid))
        assert wishlist.is_archived is True

    def test_archive_wishlist_non_existing_wishlist(self, mediator):
        with pytest.raises(WishlistNotFound):
            mediator.handle(ArchiveWishlist(uuid=uuid.uuid4()))

    def test_archive_wishlist_already_archived(
        self, mediator, wishlist_repository, archived_wishlist
    ):
        wishlist_repository.add(archived_wishlist)
        with pytest.raises(WishlistAlreadyArchived):
            mediator.handle(ArchiveWishlist(uuid=archived_wishlist.uuid))

    def test_archive_wishlist_makes_it_private(
        self, mediator, wishlist_repository, wishlist
    ):
        wishlist.is_public = True
        wishlist_repository.add(wishlist)
        mediator.handle(ArchiveWishlist(uuid=wishlist.uuid))
        assert wishlist.is_archived is True
        assert wishlist.is_public is False


class TestUnarchiveWishlist:
    def test_unarchive_wishlist(self, mediator, wishlist_repository, archived_wishlist):
        wishlist_repository.add(archived_wishlist)
        mediator.handle(UnarchiveWishlist(uuid=archived_wishlist.uuid))
        assert archived_wishlist.is_archived is False

    def test_unarchive_wishlist_non_existing_wishlist(self, mediator):
        with pytest.raises(WishlistNotFound):
            mediator.handle(UnarchiveWishlist(uuid=uuid.uuid4()))

    def test_unarchive_wishlist_not_archived(
        self, mediator, wishlist_repository, wishlist
    ):
        wishlist_repository.add(wishlist)
        with pytest.raises(WishlistNotArchived):
            mediator.handle(UnarchiveWishlist(uuid=wishlist.uuid))


class TestChangeWishlistVisibility:
    def test_change_wishlist_visibility(self, mediator, wishlist_repository, wishlist):
        wishlist_repository.add(wishlist)
        assert wishlist.is_public is False
        mediator.handle(ChangeWishlistVisibility(uuid=wishlist.uuid, is_public=True))
        assert wishlist.is_public is True

    def test_change_wishlist_visibility_to_private(
        self, mediator, wishlist_repository, wishlist
    ):
        wishlist.is_public = True
        wishlist_repository.add(wishlist)
        mediator.handle(ChangeWishlistVisibility(uuid=wishlist.uuid, is_public=False))
        assert wishlist.is_public is False

    def test_change_wishlist_visibility_non_existing_wishlist(self, mediator):
        with pytest.raises(WishlistNotFound):
            mediator.handle(ChangeWishlistVisibility(uuid=uuid.uuid4(), is_public=True))

    def test_change_wishlist_visibility_on_archived_rejected(
        self, mediator, wishlist_repository, archived_wishlist
    ):
        wishlist_repository.add(archived_wishlist)
        with pytest.raises(WishlistAlreadyArchived):
            mediator.handle(
                ChangeWishlistVisibility(uuid=archived_wishlist.uuid, is_public=True)
            )
