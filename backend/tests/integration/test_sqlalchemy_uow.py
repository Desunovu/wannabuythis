import pytest
from sqlalchemy import text
from sqlalchemy.orm import Session

from src.shared.application.exceptions import UserNotFound


class TestSQLAlchemyUnitOfWork:
    def test_uow_can_use_repositories(self, sqlalchemy_uow):
        with sqlalchemy_uow:
            assert sqlalchemy_uow.user_repository
            assert sqlalchemy_uow.refresh_token_repository
            assert sqlalchemy_uow.wishlist_repository

    def test_uow_reuses_request_session(
        self, sqlalchemy_uow, integration_test_container
    ):
        with sqlalchemy_uow:
            assert sqlalchemy_uow.session is integration_test_container.get(Session)

    def test_uow_can_commit(self, sqlalchemy_uow, user):
        with sqlalchemy_uow:
            sqlalchemy_uow.user_repository.add(user)
            sqlalchemy_uow.commit()

        assert sqlalchemy_uow.user_repository.get(user.username) == user

    def test_uow_rollback_uncommitted_changes(self, sqlalchemy_uow, user):
        with sqlalchemy_uow:
            sqlalchemy_uow.user_repository.add(user)

        with pytest.raises(Exception):
            _user = sqlalchemy_uow.user_repository.get(user.username)

    def test_uow_rollback_on_error(self, sqlalchemy_uow, user):
        with pytest.raises(Exception):
            with sqlalchemy_uow:
                sqlalchemy_uow.user_repository.add(user)
                raise Exception

        with pytest.raises(UserNotFound):
            _user = sqlalchemy_uow.user_repository.get(user.username)

    def test_session_closed_on_success(self, sqlalchemy_uow, user):
        closed = []
        with sqlalchemy_uow as uow:
            real_close = uow.session.close
            uow.session.close = lambda: closed.append(True) or real_close()

        assert closed == [True]

    def test_session_closed_on_error(self, sqlalchemy_uow, user):
        closed = []
        with pytest.raises(Exception):
            with sqlalchemy_uow as uow:
                real_close = uow.session.close
                uow.session.close = lambda: closed.append(True) or real_close()
                raise Exception

        assert closed == [True]


class TestLockingReads:
    def test_locking_read_overrides_stale_identity_map(
        self, db_session, sqlalchemy_uow, user
    ):
        db_session.add(user)
        db_session.commit()

        with sqlalchemy_uow:
            sqlalchemy_uow.user_repository.get_readonly(user.username)  # auth read

            db_session.execute(
                text(
                    "UPDATE users SET is_active = :is_active WHERE username = :username"
                ),
                {"is_active": False, "username": user.username},
            )

            loaded = sqlalchemy_uow.user_repository.get(user.username)  # locking read

            assert loaded.is_active is False
