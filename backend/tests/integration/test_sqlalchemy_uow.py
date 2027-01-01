import pytest
from sqlalchemy import text
from sqlalchemy.orm import Session

from src.modules.users.domain.email import Email
from src.modules.users.domain.exceptions import UserNotFound
from src.modules.users.domain.model import User
from src.modules.wishlists.domain.model import Wishlist, WishlistItem
from src.modules.wishlists.domain.names import WishlistItemName, WishlistName


class TestSQLAlchemyUnitOfWork:
    def test_repositories_register_with_request_uow(
        self, sqlalchemy_uow, user_repository, wishlist_repository
    ):
        assert set(sqlalchemy_uow.aggregate_repositories) == {
            user_repository,
            wishlist_repository,
        }

    def test_uow_reuses_request_session(
        self, sqlalchemy_uow, integration_test_container
    ):
        with sqlalchemy_uow:
            assert sqlalchemy_uow.session is integration_test_container.get(Session)

    def test_repositories_reuse_request_session(
        self, user_repository, wishlist_repository, integration_test_container
    ):
        request_session = integration_test_container.get(Session)
        assert user_repository.session is request_session
        assert wishlist_repository.session is request_session

    def test_uow_can_commit(self, sqlalchemy_uow, user_repository, user):
        with sqlalchemy_uow:
            user_repository.add(user)
            sqlalchemy_uow.commit()

        assert user_repository.get(user.username) == user

    def test_uow_rollback_uncommitted_changes(
        self, sqlalchemy_uow, user_repository, user
    ):
        with sqlalchemy_uow:
            user_repository.add(user)

        with pytest.raises(UserNotFound):
            _user = user_repository.get(user.username)

    def test_uow_rollback_on_error(self, sqlalchemy_uow, user_repository, user):
        with pytest.raises(RuntimeError), sqlalchemy_uow:
            user_repository.add(user)
            raise RuntimeError

        with pytest.raises(UserNotFound):
            _user = user_repository.get(user.username)


class TestValueObjectMapping:
    def test_round_trip_restores_value_objects(
        self, db_session, fresh_db_session, user, populated_wishlist
    ):
        db_session.add(user)
        db_session.add(populated_wishlist)
        db_session.commit()

        loaded_user = fresh_db_session.get(User, user.username)
        loaded_wishlist = fresh_db_session.get(Wishlist, populated_wishlist.uuid)
        loaded_item = fresh_db_session.get(
            WishlistItem, populated_wishlist.items[0].uuid
        )

        assert isinstance(loaded_user.email, Email)
        assert loaded_user.email == user.email
        assert isinstance(loaded_wishlist.name, WishlistName)
        assert loaded_wishlist.name == populated_wishlist.name
        assert isinstance(loaded_item.name, WishlistItemName)
        assert loaded_item.name == populated_wishlist.items[0].name


class TestSQLAlchemyRefreshTokenStore:
    def test_store_reuses_request_session(
        self, refresh_token_store, integration_test_container
    ):
        assert refresh_token_store.session is integration_test_container.get(Session)


class TestLockingReads:
    def test_locking_read_overrides_stale_identity_map(
        self, db_session, sqlalchemy_uow, user_repository, user
    ):
        db_session.add(user)
        db_session.commit()

        with sqlalchemy_uow:
            user_repository.get_readonly(user.username)  # auth read

            db_session.execute(
                text(
                    "UPDATE users SET is_active = :is_active WHERE username = :username"
                ),
                {"is_active": False, "username": user.username},
            )

            loaded = user_repository.get(user.username)  # locking read

            assert loaded.is_active is False
