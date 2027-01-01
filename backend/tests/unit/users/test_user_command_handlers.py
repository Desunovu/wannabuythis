import datetime
import logging

import pytest

from src.modules.users.application.commands import (
    ActivateUser,
    ActivateUserWithToken,
    BootstrapAdmin,
    ChangeEmail,
    ChangePasswordWithOldPassword,
    ChangePasswordWithoutOldPassword,
    ConfirmEmailChange,
    CreateUser,
    DeactivateUser,
    GenerateAuthToken,
    RefreshAccessToken,
    RequestEmailChange,
    ResendActivationToken,
    RevokeRefreshToken,
)
from src.modules.users.application.exceptions import (
    ActivationTokenVerificationError,
    CodeVerificationError,
    PasswordValidationError,
    PasswordVerificationError,
)
from src.modules.users.application.password_manager import PasswordManager
from src.modules.users.application.refresh_token_service import RefreshTokenService
from src.modules.users.application.verification_codes import (
    generate_activation_token,
)
from src.modules.users.domain.email import Email
from src.modules.users.domain.exceptions import (
    InvalidEmail,
    SuperuserCannotBeDeactivated,
    UserAlreadyActive,
    UserAlreadyDeactivated,
    UserEmailExists,
    UserExists,
    UserNotActive,
    UserNotFound,
)
from src.modules.users.domain.tokens import RefreshToken
from src.shared.exceptions import InvalidUsername, TokenException


def _store_refresh_token(refresh_token_store, username, token, expires_in):
    now = datetime.datetime.now(datetime.UTC)
    refresh_token_store.add(
        RefreshToken(
            username=username,
            token_hash=RefreshTokenService.hash_token(token),
            created_at=now,
            expires_at=now + expires_in,
        )
    )


def _issue_token_pair(mediator, username, password):
    return mediator.handle(GenerateAuthToken(username=username, password=password))


def _assert_refresh_token_revoked(refresh_token_store, raw_token):
    stored = refresh_token_store.get_by_hash(RefreshTokenService.hash_token(raw_token))
    assert stored is not None
    assert stored.is_revoked()


class TestCreateUser:
    def test_create_user(self, mediator, user_repository, valid_password):
        mediator.handle(
            CreateUser(
                username="testuser",
                email="testemail@example.com",
                password=valid_password,
            )
        )
        assert user_repository.get("testuser") is not None

    def test_create_user_dispatches_user_created_event(
        self, mediator, valid_password, activation_token_storage
    ):
        mediator.handle(
            CreateUser(
                username="testuser",
                email="testemail@example.com",
                password=valid_password,
            )
        )
        assert activation_token_storage.get_activation_token("testuser") is not None

    def test_create_user_invalid_password(self, mediator, invalid_password):
        with pytest.raises(PasswordValidationError):
            mediator.handle(
                CreateUser(
                    username="testuser",
                    email="testemail@example.com",
                    password=invalid_password,
                )
            )

    def test_create_user_with_existing_username_ignoring_case(
        self, mediator, user_repository, user, valid_password
    ):
        user_repository.add(user)
        with pytest.raises(UserExists):
            mediator.handle(
                CreateUser(
                    username=user.username.upper(),
                    email="testemail@example.com",
                    password=valid_password,
                )
            )

    @pytest.mark.parametrize(
        "username",
        [
            "",
            "   ",
            "ab",
            "admin",
            "ADMIN",
            "123",
            "a b",
            "a" * 51,
            # "ß" casefolds to "ss", so the canonical value exceeds the limit.
            "a" * 28 + "ß",
        ],
    )
    def test_create_user_invalid_username(self, mediator, username, valid_password):
        with pytest.raises(InvalidUsername):
            mediator.handle(
                CreateUser(
                    username=username,
                    email="testemail@example.com",
                    password=valid_password,
                )
            )

    @pytest.mark.parametrize(
        "invalid_email", ["", "   ", "not-an-email", "user@", "@example.com"]
    )
    def test_create_user_invalid_email(self, mediator, invalid_email, valid_password):
        with pytest.raises(InvalidEmail):
            mediator.handle(
                CreateUser(
                    username="testuser",
                    email=invalid_email,
                    password=valid_password,
                )
            )

    def test_create_user_accepts_username_at_max_length(
        self, mediator, user_repository, valid_password
    ):
        # The raw value is longer than the limit, but trimming happens first.
        username = "  " + "a" * 29 + "  "
        mediator.handle(
            CreateUser(
                username=username,
                email="maxlength@example.com",
                password=valid_password,
            )
        )
        user = user_repository.get("a" * 29)
        assert user is not None
        assert user.username == "a" * 29

    def test_create_user_canonicalizes_username(
        self, mediator, user_repository, valid_password
    ):
        mediator.handle(
            CreateUser(
                username="  MixedCaseUser  ",
                email="mixedcase@example.com",
                password=valid_password,
            )
        )
        user = user_repository.get("mixedcaseuser")
        assert user is not None
        assert user.username == "mixedcaseuser"

    def test_create_user_canonicalizes_email(
        self, mediator, user_repository, valid_password
    ):
        mediator.handle(
            CreateUser(
                username="testuser",
                email="  Foo.Bar@Example.COM  ",
                password=valid_password,
            )
        )
        assert user_repository.get("testuser").email == "foo.bar@example.com"

    def test_create_user_with_existing_email_ignoring_case(
        self, mediator, user_repository, user, valid_password
    ):
        user_repository.add(user)
        with pytest.raises(UserEmailExists):
            mediator.handle(
                CreateUser(
                    username="anotheruser",
                    email="  TESTEMAIL@Example.com  ",
                    password=valid_password,
                )
            )


class TestBootstrapAdmin:
    @staticmethod
    def _create_admin(
        mediator, password, *, username="admin", email="admin@example.com"
    ):
        """Run the command, which additionally allows the reserved ``admin`` name."""
        return mediator.handle(
            BootstrapAdmin(username=username, email=email, password=password)
        )

    def test_creates_active_superuser(self, mediator, user_repository, valid_password):
        self._create_admin(mediator, valid_password)

        user = user_repository.get("admin")
        assert user.is_active is True
        assert user.is_superuser is True
        assert user.email == "admin@example.com"
        assert PasswordManager().verify_password(valid_password, user.password_hash)

    def test_second_run_fails_without_replacing_the_user(
        self, mediator, user_repository, valid_password
    ):
        self._create_admin(mediator, valid_password)
        original = user_repository.get("admin")

        with pytest.raises(UserExists):
            self._create_admin(mediator, valid_password)

        assert user_repository.get("admin") is original

    def test_refuses_conflicting_username(
        self, mediator, user_repository, user, valid_password
    ):
        user_repository.add(user)

        with pytest.raises(UserExists):
            self._create_admin(
                mediator,
                valid_password,
                username=user.username,
                email="another@example.com",
            )

    def test_refuses_email_owned_by_another_user(
        self, mediator, user_repository, user, valid_password
    ):
        user_repository.add(user)

        with pytest.raises(UserEmailExists):
            self._create_admin(mediator, valid_password, email=user.email)

    def test_refuses_invalid_email(self, mediator, valid_password):
        with pytest.raises(InvalidEmail):
            self._create_admin(mediator, valid_password, email="not-an-email")


class TestGenerateAuthToken:
    def test_generate_auth_token_and_get_username(
        self, mediator, user_repository, user, valid_password, refresh_token_store
    ):
        user_repository.add(user)
        token_pair = mediator.handle(
            GenerateAuthToken(
                username=user.username,
                password=valid_password,
            )
        )
        assert token_pair.access_token
        assert token_pair.refresh_token
        stored_refresh_token = refresh_token_store.get_by_hash(
            RefreshTokenService.hash_token(token_pair.refresh_token)
        )
        assert stored_refresh_token is not None
        assert stored_refresh_token.username == user.username

    def test_inactive_user_not_allowed_to_generate_auth_token(
        self, mediator, user_repository, deactivated_user, valid_password
    ):
        user_repository.add(deactivated_user)
        command = GenerateAuthToken(
            username=deactivated_user.username,
            password=valid_password,
        )

        with pytest.raises(UserNotActive):
            mediator.handle(command)

    def test_generate_auth_token_ignoring_username_case(
        self, mediator, user_repository, user, valid_password
    ):
        user_repository.add(user)
        token_pair = mediator.handle(
            GenerateAuthToken(
                username=f"  {user.username.upper()}  ",
                password=valid_password,
            )
        )
        assert token_pair.access_token

    def test_generate_auth_token_wrong_username(self, mediator):
        # A structurally invalid username is not a validation error: it simply
        # does not match any stored user.
        with pytest.raises(UserNotFound):
            mediator.handle(
                GenerateAuthToken(
                    username="  non-existing-user  ",
                    password="password",
                )
            )

    def test_generate_auth_token_wrong_password(self, mediator, user_repository, user):
        user_repository.add(user)
        with pytest.raises(PasswordVerificationError):
            mediator.handle(
                GenerateAuthToken(
                    username=user.username,
                    password="wrong-password",
                )
            )

    def test_login_does_not_log_password(
        self, caplog, mediator, user_repository, user, valid_password
    ):
        caplog.set_level(logging.INFO)
        user_repository.add(user)

        mediator.handle(
            GenerateAuthToken(
                username=user.username,
                password=valid_password,
            )
        )

        assert valid_password not in caplog.text


class TestRefreshAccessToken:
    def test_refresh_access_token(
        self, mediator, user_repository, user, valid_password, refresh_token_store
    ):
        user_repository.add(user)
        old_token_pair = mediator.handle(
            GenerateAuthToken(username=user.username, password=valid_password)
        )

        new_token_pair = mediator.handle(
            RefreshAccessToken(refresh_token=old_token_pair.refresh_token)
        )

        assert new_token_pair.access_token
        assert new_token_pair.refresh_token != old_token_pair.refresh_token
        old_refresh_token = refresh_token_store.get_by_hash(
            RefreshTokenService.hash_token(old_token_pair.refresh_token)
        )
        assert old_refresh_token is not None
        assert old_refresh_token.is_revoked()
        new_refresh_token = refresh_token_store.get_by_hash(
            RefreshTokenService.hash_token(new_token_pair.refresh_token)
        )
        assert new_refresh_token is not None
        assert not new_refresh_token.is_revoked()

    def test_refresh_access_token_rotates_pair_once(
        self, mediator, user_repository, user, valid_password
    ):
        user_repository.add(user)
        token_pair = mediator.handle(
            GenerateAuthToken(username=user.username, password=valid_password)
        )
        mediator.handle(RefreshAccessToken(refresh_token=token_pair.refresh_token))

        with pytest.raises(TokenException):
            mediator.handle(RefreshAccessToken(refresh_token=token_pair.refresh_token))

    def test_refresh_access_token_with_unknown_token(self, mediator):
        with pytest.raises(TokenException):
            mediator.handle(RefreshAccessToken(refresh_token="unknown-token"))

    def test_refresh_access_token_with_expired_token(
        self, mediator, user_repository, user, refresh_token_store
    ):
        _store_refresh_token(
            refresh_token_store=refresh_token_store,
            username=user.username,
            token="expired-token",
            expires_in=-datetime.timedelta(days=1),
        )
        user_repository.add(user)

        with pytest.raises(TokenException):
            mediator.handle(RefreshAccessToken(refresh_token="expired-token"))

    def test_refresh_access_token_of_inactive_user(
        self, mediator, user_repository, deactivated_user, refresh_token_store
    ):
        _store_refresh_token(
            refresh_token_store=refresh_token_store,
            username=deactivated_user.username,
            token="deactivated-user-token",
            expires_in=datetime.timedelta(days=1),
        )
        user_repository.add(deactivated_user)

        with pytest.raises(TokenException):
            mediator.handle(RefreshAccessToken(refresh_token="deactivated-user-token"))

    def test_refresh_access_token_of_inactive_user_with_revoked_token(
        self, mediator, user_repository, deactivated_user, refresh_token_store
    ):
        _store_refresh_token(
            refresh_token_store=refresh_token_store,
            username=deactivated_user.username,
            token="revoked-token",
            expires_in=datetime.timedelta(days=1),
        )
        user_repository.add(deactivated_user)
        refresh_token_store.revoke(
            RefreshTokenService.hash_token("revoked-token"),
            revoked_at=datetime.datetime.now(datetime.UTC),
        )

        with pytest.raises(TokenException):
            mediator.handle(RefreshAccessToken(refresh_token="revoked-token"))

    def test_refresh_access_token_of_deleted_user(
        self, mediator, user_repository, refresh_token_store
    ):
        _store_refresh_token(
            refresh_token_store=refresh_token_store,
            username="deleted-user",
            token="deleted-user-token",
            expires_in=datetime.timedelta(days=1),
        )

        with pytest.raises(TokenException):
            mediator.handle(RefreshAccessToken(refresh_token="deleted-user-token"))


class TestRevokeRefreshToken:
    def test_revoke_refresh_token(
        self, mediator, user_repository, user, valid_password, refresh_token_store
    ):
        user_repository.add(user)
        token_pair = mediator.handle(
            GenerateAuthToken(username=user.username, password=valid_password)
        )

        mediator.handle(RevokeRefreshToken(refresh_token=token_pair.refresh_token))

        stored_token = refresh_token_store.get_by_hash(
            RefreshTokenService.hash_token(token_pair.refresh_token)
        )
        assert stored_token is not None
        assert stored_token.is_revoked()

    def test_revoke_refresh_token_is_idempotent(
        self, mediator, user_repository, user, valid_password, refresh_token_store
    ):
        user_repository.add(user)
        token_pair = mediator.handle(
            GenerateAuthToken(username=user.username, password=valid_password)
        )
        token_hash = RefreshTokenService.hash_token(token_pair.refresh_token)
        mediator.handle(RevokeRefreshToken(refresh_token=token_pair.refresh_token))
        revoked_at = refresh_token_store.get_by_hash(token_hash).revoked_at

        mediator.handle(RevokeRefreshToken(refresh_token=token_pair.refresh_token))

        assert refresh_token_store.get_by_hash(token_hash).revoked_at == revoked_at

    def test_revoke_unknown_refresh_token(self, mediator):
        mediator.handle(RevokeRefreshToken(refresh_token="unknown-token"))

    def test_revoke_expired_refresh_token(
        self, mediator, user_repository, user, refresh_token_store
    ):
        _store_refresh_token(
            refresh_token_store=refresh_token_store,
            username=user.username,
            token="expired-token",
            expires_in=-datetime.timedelta(days=1),
        )

        mediator.handle(RevokeRefreshToken(refresh_token="expired-token"))

        stored_token = refresh_token_store.get_by_hash(
            RefreshTokenService.hash_token("expired-token")
        )
        assert stored_token.is_revoked()

    def test_revoke_refresh_token_revokes_only_supplied_session(
        self, mediator, user_repository, user, valid_password, refresh_token_store
    ):
        user_repository.add(user)
        first_token_pair = mediator.handle(
            GenerateAuthToken(username=user.username, password=valid_password)
        )
        second_token_pair = mediator.handle(
            GenerateAuthToken(username=user.username, password=valid_password)
        )

        mediator.handle(
            RevokeRefreshToken(refresh_token=first_token_pair.refresh_token)
        )

        second_token = refresh_token_store.get_by_hash(
            RefreshTokenService.hash_token(second_token_pair.refresh_token)
        )
        assert second_token is not None
        assert not second_token.is_revoked()


class TestChangePassword:
    def test_change_password_by_admin(
        self, mediator, user_repository, user, valid_new_password
    ):
        user_repository.add(user)
        old_password_hash = user.password_hash
        command = ChangePasswordWithoutOldPassword(
            username=user.username,
            new_password=valid_new_password,
        )

        mediator.handle(command)

        assert user.password_hash != old_password_hash

    def test_change_password_by_user(
        self, mediator, user_repository, user, valid_password, valid_new_password
    ):
        user_repository.add(user)
        old_password_hash = user.password_hash
        command = ChangePasswordWithOldPassword(
            username=user.username,
            new_password=valid_new_password,
            old_password=valid_password,
        )

        mediator.handle(command)

        assert user.password_hash != old_password_hash

    def test_change_password_by_admin_revokes_all_refresh_tokens(
        self,
        mediator,
        user_repository,
        user,
        valid_password,
        valid_new_password,
        refresh_token_store,
    ):
        user_repository.add(user)
        first_token_pair = _issue_token_pair(mediator, user.username, valid_password)
        second_token_pair = _issue_token_pair(mediator, user.username, valid_password)

        mediator.handle(
            ChangePasswordWithoutOldPassword(
                username=user.username,
                new_password=valid_new_password,
            )
        )

        _assert_refresh_token_revoked(
            refresh_token_store, first_token_pair.refresh_token
        )
        _assert_refresh_token_revoked(
            refresh_token_store, second_token_pair.refresh_token
        )

    def test_change_password_by_user_revokes_all_refresh_tokens(
        self,
        mediator,
        user_repository,
        user,
        valid_password,
        valid_new_password,
        refresh_token_store,
    ):
        user_repository.add(user)
        first_token_pair = _issue_token_pair(mediator, user.username, valid_password)
        second_token_pair = _issue_token_pair(mediator, user.username, valid_password)

        mediator.handle(
            ChangePasswordWithOldPassword(
                username=user.username,
                new_password=valid_new_password,
                old_password=valid_password,
            )
        )

        _assert_refresh_token_revoked(
            refresh_token_store, first_token_pair.refresh_token
        )
        _assert_refresh_token_revoked(
            refresh_token_store, second_token_pair.refresh_token
        )

    def test_change_password_revokes_only_target_user_tokens(
        self,
        mediator,
        user_repository,
        user,
        second_user,
        valid_password,
        valid_new_password,
        refresh_token_store,
    ):
        user_repository.add(user)
        user_repository.add(second_user)
        target_token_pair = _issue_token_pair(mediator, user.username, valid_password)
        other_token_pair = _issue_token_pair(
            mediator, second_user.username, valid_password
        )

        mediator.handle(
            ChangePasswordWithOldPassword(
                username=user.username,
                new_password=valid_new_password,
                old_password=valid_password,
            )
        )

        _assert_refresh_token_revoked(
            refresh_token_store, target_token_pair.refresh_token
        )
        other_token = refresh_token_store.get_by_hash(
            RefreshTokenService.hash_token(other_token_pair.refresh_token)
        )
        assert other_token is not None
        assert not other_token.is_revoked()

    def test_failed_password_change_does_not_revoke_tokens(
        self,
        mediator,
        user_repository,
        user,
        invalid_password,
        valid_password,
        valid_new_password,
        refresh_token_store,
    ):
        user_repository.add(user)
        token_pair = _issue_token_pair(mediator, user.username, valid_password)

        with pytest.raises(PasswordVerificationError):
            mediator.handle(
                ChangePasswordWithOldPassword(
                    username=user.username,
                    new_password=valid_new_password,
                    old_password=invalid_password,
                )
            )

        stored = refresh_token_store.get_by_hash(
            RefreshTokenService.hash_token(token_pair.refresh_token)
        )
        assert stored is not None
        assert not stored.is_revoked()

    def test_invalid_new_password_does_not_revoke_tokens(
        self,
        mediator,
        user_repository,
        user,
        invalid_password,
        valid_password,
        refresh_token_store,
    ):
        user_repository.add(user)
        token_pair = _issue_token_pair(mediator, user.username, valid_password)

        with pytest.raises(PasswordValidationError):
            mediator.handle(
                ChangePasswordWithoutOldPassword(
                    username=user.username,
                    new_password=invalid_password,
                )
            )

        stored = refresh_token_store.get_by_hash(
            RefreshTokenService.hash_token(token_pair.refresh_token)
        )
        assert stored is not None
        assert not stored.is_revoked()

    def test_change_password_non_existing_user(
        self, mediator, valid_password, valid_new_password
    ):
        command_for_admin = ChangePasswordWithoutOldPassword(
            username="non-existing-user",
            new_password=valid_new_password,
        )
        command_for_user = ChangePasswordWithOldPassword(
            username="non-existing-user",
            new_password=valid_new_password,
            old_password=valid_password,
        )

        for command in [command_for_admin, command_for_user]:
            with pytest.raises(UserNotFound):
                mediator.handle(command)

    def test_change_password_wrong_old_password(
        self, mediator, user_repository, user, invalid_password, valid_new_password
    ):
        user_repository.add(user)
        command = ChangePasswordWithOldPassword(
            username=user.username,
            new_password=valid_new_password,
            old_password=invalid_password,
        )

        with pytest.raises(PasswordVerificationError):
            mediator.handle(command)

    def test_change_password_invalid_password(
        self, mediator, user_repository, user, invalid_password, valid_password
    ):
        user_repository.add(user)
        command_for_admin = ChangePasswordWithoutOldPassword(
            username=user.username,
            new_password=invalid_password,
        )
        command_for_user = ChangePasswordWithOldPassword(
            username=user.username,
            new_password=invalid_password,
            old_password=valid_password,
        )

        for command in [command_for_admin, command_for_user]:
            with pytest.raises(PasswordValidationError):
                mediator.handle(command)


class TestChangeEmail:
    def test_update_email(self, mediator, user_repository, user, new_email):
        user_repository.add(user)
        mediator.handle(ChangeEmail(username=user.username, new_email=new_email))
        assert user.email == new_email

    def test_update_email_non_existing_user(self, mediator, new_email):
        with pytest.raises(UserNotFound):
            mediator.handle(
                ChangeEmail(username="non-existing-user", new_email=new_email)
            )

    def test_update_email_canonicalizes(self, mediator, user_repository, user):
        user_repository.add(user)
        mediator.handle(
            ChangeEmail(username=user.username, new_email=" NEW@Example.COM ")
        )
        assert user.email == "new@example.com"

    def test_update_email_to_existing_email_ignoring_case(
        self, mediator, user_repository, user, second_user
    ):
        user_repository.add(user)
        user_repository.add(second_user)
        with pytest.raises(UserEmailExists):
            mediator.handle(
                ChangeEmail(username=user.username, new_email="SECONDUSER@example.com")
            )

    def test_update_email_to_own_email_ignoring_case(
        self, mediator, user_repository, user, email
    ):
        user_repository.add(user)
        mediator.handle(ChangeEmail(username=user.username, new_email=email.upper()))
        assert user.email == email

    @pytest.mark.parametrize("invalid_email", ["", "not-an-email", "user@"])
    def test_update_email_invalid(self, mediator, user_repository, user, invalid_email):
        user_repository.add(user)
        original_email = user.email

        with pytest.raises(InvalidEmail):
            mediator.handle(
                ChangeEmail(username=user.username, new_email=invalid_email)
            )

        assert user.email == original_email


class TestRequestEmailChange:
    def test_request_email_change(
        self, mediator, user_repository, user, new_email, email_change_code_storage
    ):
        user_repository.add(user)

        mediator.handle(
            RequestEmailChange(
                username=user.username, new_email=f" {new_email.upper()} "
            )
        )

        pending = email_change_code_storage.get(user.username)
        assert pending is not None
        assert pending.new_email == new_email
        assert user.email != new_email

    def test_request_email_change_to_existing_email(
        self, mediator, user_repository, user, second_user, email_change_code_storage
    ):
        user_repository.add(user)
        user_repository.add(second_user)

        with pytest.raises(UserEmailExists):
            mediator.handle(
                RequestEmailChange(username=user.username, new_email=second_user.email)
            )

        assert email_change_code_storage.get(user.username) is None

    def test_request_email_change_invalid_email(
        self, mediator, user_repository, user, email_change_code_storage
    ):
        user_repository.add(user)

        with pytest.raises(InvalidEmail):
            mediator.handle(
                RequestEmailChange(username=user.username, new_email="not-an-email")
            )

        assert email_change_code_storage.get(user.username) is None


class TestConfirmEmailChange:
    @staticmethod
    def _request_email_change_code(mediator, storage, user, new_email):
        mediator.handle(RequestEmailChange(username=user.username, new_email=new_email))
        pending = storage.get(user.username)
        assert pending is not None
        return pending.code

    def test_confirm_email_change(
        self, mediator, user_repository, user, new_email, email_change_code_storage
    ):
        user_repository.add(user)
        code = self._request_email_change_code(
            mediator, email_change_code_storage, user, new_email
        )

        mediator.handle(ConfirmEmailChange(username=user.username, code=code))

        assert user.email == new_email
        assert email_change_code_storage.get(user.username) is None

    def test_confirm_email_change_with_wrong_code(
        self, mediator, user_repository, user, new_email, email_change_code_storage
    ):
        user_repository.add(user)
        self._request_email_change_code(
            mediator, email_change_code_storage, user, new_email
        )

        with pytest.raises(CodeVerificationError):
            mediator.handle(
                ConfirmEmailChange(username=user.username, code="wrong-code")
            )

        assert user.email != new_email
        assert email_change_code_storage.get(user.username) is not None

    def test_confirm_email_change_without_request(
        self, mediator, user_repository, user
    ):
        user_repository.add(user)

        with pytest.raises(CodeVerificationError):
            mediator.handle(ConfirmEmailChange(username=user.username, code="12345678"))

    def test_confirm_email_change_when_email_is_taken(
        self,
        mediator,
        user_repository,
        user,
        second_user,
        new_email,
        email_change_code_storage,
    ):
        user_repository.add(user)
        code = self._request_email_change_code(
            mediator, email_change_code_storage, user, new_email
        )

        second_user.email = Email(new_email)
        user_repository.add(second_user)

        with pytest.raises(UserEmailExists):
            mediator.handle(ConfirmEmailChange(username=user.username, code=code))

        assert user.email != new_email


class TestActivateUser:
    def test_activate_user(self, mediator, user_repository, deactivated_user):
        user_repository.add(deactivated_user)
        mediator.handle(ActivateUser(username=deactivated_user.username))
        assert deactivated_user.is_active is True

    def test_activate_non_existing_user(self, mediator):
        with pytest.raises(UserNotFound):
            mediator.handle(ActivateUser(username="non-existing-user"))

    def test_activate_already_active_user(
        self, mediator, user_repository, activated_user
    ):
        user_repository.add(activated_user)
        with pytest.raises(UserAlreadyActive):
            mediator.handle(ActivateUser(username=activated_user.username))


class TestActivateUserWithToken:
    @staticmethod
    def _create_token(user, activation_token_storage):
        token = generate_activation_token()
        activation_token_storage.save_activation_token(
            username=user.username, token=token
        )
        return token

    def test_activate_user_with_token(
        self,
        mediator,
        user_repository,
        deactivated_user,
        activation_token_storage,
        refresh_token_store,
    ):
        user_repository.add(deactivated_user)
        token = self._create_token(deactivated_user, activation_token_storage)

        token_pair = mediator.handle(
            ActivateUserWithToken(username=deactivated_user.username, token=token)
        )

        assert deactivated_user.is_active
        assert token_pair.access_token
        stored_refresh_token = refresh_token_store.get_by_hash(
            RefreshTokenService.hash_token(token_pair.refresh_token)
        )
        assert stored_refresh_token is not None
        assert stored_refresh_token.username == deactivated_user.username
        assert (
            activation_token_storage.get_activation_token(deactivated_user.username)
            is None
        )

    def test_activation_succeeds_when_token_cleanup_fails(
        self,
        mediator,
        user_repository,
        deactivated_user,
        activation_token_storage,
    ):
        user_repository.add(deactivated_user)
        token = self._create_token(deactivated_user, activation_token_storage)
        activation_token_storage.delete_error = RuntimeError("storage unavailable")

        token_pair = mediator.handle(
            ActivateUserWithToken(username=deactivated_user.username, token=token)
        )

        assert deactivated_user.is_active
        assert token_pair.access_token
        assert token_pair.refresh_token

    def test_wrong_token(self, mediator, user_repository, deactivated_user):
        user_repository.add(deactivated_user)

        with pytest.raises(ActivationTokenVerificationError):
            mediator.handle(
                ActivateUserWithToken(
                    username=deactivated_user.username, token="wrong-token"
                )
            )

    def test_already_active_user(
        self,
        mediator,
        user_repository,
        activated_user,
        activation_token_storage,
    ):
        user_repository.add(activated_user)
        token = self._create_token(activated_user, activation_token_storage)

        with pytest.raises(UserAlreadyActive):
            mediator.handle(
                ActivateUserWithToken(username=activated_user.username, token=token)
            )


class TestResendActivationToken:
    def test_resend_activation_token(
        self,
        caplog,
        mediator,
        user_repository,
        deactivated_user,
        activation_token_storage,
    ):
        caplog.set_level(logging.INFO)
        user_repository.add(deactivated_user)

        mediator.handle(ResendActivationToken(username=deactivated_user.username))

        assert deactivated_user.email in caplog.text
        token = activation_token_storage.get_activation_token(deactivated_user.username)
        assert token is not None
        assert (
            f"/activate?username={deactivated_user.username}&token={token}"
            in caplog.text
        )

    def test_resend_activation_token_replaces_previous_token(
        self, mediator, user_repository, deactivated_user, activation_token_storage
    ):
        user_repository.add(deactivated_user)
        activation_token_storage.save_activation_token(
            username=deactivated_user.username, token="old-token"
        )

        mediator.handle(ResendActivationToken(username=deactivated_user.username))

        token = activation_token_storage.get_activation_token(deactivated_user.username)
        assert token is not None
        assert token != "old-token"

    def test_resend_activation_token_respects_cooldown(
        self,
        caplog,
        mediator,
        user_repository,
        deactivated_user,
        activation_token_storage,
    ):
        caplog.set_level(logging.INFO)
        user_repository.add(deactivated_user)
        mediator.handle(ResendActivationToken(username=deactivated_user.username))
        first_token = activation_token_storage.get_activation_token(
            deactivated_user.username
        )
        caplog.clear()

        mediator.handle(ResendActivationToken(username=deactivated_user.username))

        assert "Fake email notificator" not in caplog.text
        assert (
            activation_token_storage.get_activation_token(deactivated_user.username)
            == first_token
        )

    def test_resend_activation_token_cooldown_ignores_case(
        self,
        caplog,
        mediator,
        user_repository,
        deactivated_user,
        activation_token_storage,
    ):
        caplog.set_level(logging.INFO)
        user_repository.add(deactivated_user)
        mediator.handle(ResendActivationToken(username=deactivated_user.username))
        caplog.clear()

        mediator.handle(
            ResendActivationToken(username=f" {deactivated_user.username.upper()} ")
        )

        assert "Fake email notificator" not in caplog.text

    def test_resend_activation_token_after_cooldown_expires(
        self,
        caplog,
        mediator,
        user_repository,
        deactivated_user,
        activation_token_storage,
    ):
        caplog.set_level(logging.INFO)
        user_repository.add(deactivated_user)
        mediator.handle(ResendActivationToken(username=deactivated_user.username))
        first_token = activation_token_storage.get_activation_token(
            deactivated_user.username
        )
        caplog.clear()
        activation_token_storage.expire_resend_cooldown(deactivated_user.username)

        mediator.handle(ResendActivationToken(username=deactivated_user.username))

        assert deactivated_user.email in caplog.text
        assert (
            activation_token_storage.get_activation_token(deactivated_user.username)
            != first_token
        )

    def test_resend_activation_token_non_existing_user(self, caplog, mediator):
        caplog.set_level(logging.INFO)

        mediator.handle(ResendActivationToken(username="non-existing-user"))

        assert "Fake email notificator" not in caplog.text

    def test_resend_activation_token_already_active(
        self,
        caplog,
        mediator,
        user_repository,
        activated_user,
        activation_token_storage,
    ):
        caplog.set_level(logging.INFO)
        user_repository.add(activated_user)

        mediator.handle(ResendActivationToken(username=activated_user.username))

        assert "Fake email notificator" not in caplog.text
        assert (
            activation_token_storage.get_activation_token(activated_user.username)
            is None
        )


class TestDeactivateUser:
    def test_deactivate_user(self, mediator, user_repository, activated_user):
        user_repository.add(activated_user)
        mediator.handle(DeactivateUser(username=activated_user.username))
        assert activated_user.is_active is False

    def test_deactivate_user_revokes_all_refresh_tokens(
        self,
        mediator,
        user_repository,
        activated_user,
        valid_password,
        refresh_token_store,
    ):
        user_repository.add(activated_user)
        first_token_pair = _issue_token_pair(
            mediator, activated_user.username, valid_password
        )
        second_token_pair = _issue_token_pair(
            mediator, activated_user.username, valid_password
        )

        mediator.handle(DeactivateUser(username=activated_user.username))

        _assert_refresh_token_revoked(
            refresh_token_store, first_token_pair.refresh_token
        )
        _assert_refresh_token_revoked(
            refresh_token_store, second_token_pair.refresh_token
        )

    def test_deactivate_non_active_user_does_not_revoke_tokens(
        self, mediator, user_repository, deactivated_user, refresh_token_store
    ):
        _store_refresh_token(
            refresh_token_store=refresh_token_store,
            username=deactivated_user.username,
            token="inactive-user-token",
            expires_in=datetime.timedelta(days=1),
        )
        user_repository.add(deactivated_user)

        with pytest.raises(UserAlreadyDeactivated):
            mediator.handle(DeactivateUser(username=deactivated_user.username))

        stored = refresh_token_store.get_by_hash(
            RefreshTokenService.hash_token("inactive-user-token")
        )
        assert stored is not None
        assert not stored.is_revoked()

    def test_deactivate_non_existing_user(self, mediator):
        with pytest.raises(UserNotFound):
            mediator.handle(DeactivateUser(username="non-existing-user"))

    def test_deactivate_non_active_user(
        self, mediator, user_repository, deactivated_user
    ):
        user_repository.add(deactivated_user)
        with pytest.raises(UserAlreadyDeactivated):
            mediator.handle(DeactivateUser(username=deactivated_user.username))

    def test_deactivate_superuser(
        self, mediator, user_repository, admin_user, refresh_token_store
    ):
        _store_refresh_token(
            refresh_token_store=refresh_token_store,
            username=admin_user.username,
            token="admin-user-token",
            expires_in=datetime.timedelta(days=1),
        )
        user_repository.add(admin_user)

        with pytest.raises(SuperuserCannotBeDeactivated):
            mediator.handle(DeactivateUser(username=admin_user.username))

        assert admin_user.is_active is True
        stored = refresh_token_store.get_by_hash(
            RefreshTokenService.hash_token("admin-user-token")
        )
        assert stored is not None
        assert not stored.is_revoked()
