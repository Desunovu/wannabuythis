import pytest
from starlette.requests import Request

from src.config import settings
from src.modules.users.application.refresh_token_service import RefreshTokenService
from src.modules.users.application.verification_codes import (
    generate_activation_token,
)
from src.modules.users.entrypoints.fastapi.auth_router import (
    REFRESH_COOKIE_NAME,
    _refresh_cookie_path,
)
from src.modules.users.ports.activation_token_storage import (
    ActivationTokenStorage,
)
from src.modules.users.ports.email_change_code_storage import EmailChangeCodeStorage
from tests.integration.helpers import app_refresh_token_store

ADMIN_USERS_URL = "/admin/users"
AUTH_REGISTER_URL = "/auth/register"
AUTH_LOGIN_URL = "/auth/login"
AUTH_REFRESH_URL = "/auth/refresh"
AUTH_LOGOUT_URL = "/auth/logout"
AUTH_ACTIVATE_URL = "/auth/activate"
AUTH_RESEND_ACTIVATION_URL = "/auth/resend-activation"
CHANGE_EMAIL_URL = "/users/me/email"
CONFIRM_EMAIL_CHANGE_URL = "/users/me/email/confirm"
CHANGE_PASSWORD_URL = "/users/me/password"
GET_CURRENT_USER_URL = "/users/me"


def _login(client, username, password):
    response = client.post(
        url=AUTH_LOGIN_URL,
        data={"username": username, "password": password},
    )
    assert response.status_code == 200
    refresh_token = response.cookies.get(REFRESH_COOKIE_NAME)
    assert refresh_token
    return response.json(), refresh_token


def _email_change_code(client, username):
    storage = client.app.state.dishka_container.get(EmailChangeCodeStorage)
    pending = storage.get(username)
    assert pending is not None
    return pending.code


class TestFastAPIUsersAdminRoutes:
    def test_get_users_returns_paginated_account_state(
        self,
        admin_client_with_deactivated_user,
        admin_user,
        deactivated_user,
    ):
        ordered = sorted([admin_user.username, deactivated_user.username])
        expected = [
            {
                "username": username,
                "is_active": username == admin_user.username,
                "is_superuser": username == admin_user.username,
            }
            for username in ordered
        ]

        response = admin_client_with_deactivated_user.get(ADMIN_USERS_URL)
        page = admin_client_with_deactivated_user.get(
            ADMIN_USERS_URL, params={"limit": 1, "offset": 1}
        )

        assert response.status_code == page.status_code == 200
        assert response.json() == expected
        assert page.json() == expected[1:]

    @pytest.mark.parametrize(
        "params",
        [
            {"limit": 0},
            {"offset": -1},
            {"limit": settings.users_pagination_max_size + 1},
        ],
    )
    def test_get_users_rejects_invalid_pagination(self, admin_client, params):
        response = admin_client.get(ADMIN_USERS_URL, params=params)

        assert response.status_code == 422

    def test_get_users_requires_admin(self, user_client):
        response = user_client.get(ADMIN_USERS_URL)

        assert response.status_code == 403

    def test_get_users_requires_authentication(self, client):
        response = client.get(ADMIN_USERS_URL)

        assert response.status_code == 401

    def test_activate_user(self, admin_client_with_deactivated_user, deactivated_user):
        url = f"{ADMIN_USERS_URL}/{deactivated_user.username}/activate"
        response = admin_client_with_deactivated_user.patch(url)
        assert response.status_code == 200

    def test_deactivate_user(self, admin_client_with_activated_user, activated_user):
        url = f"{ADMIN_USERS_URL}/{activated_user.username}/deactivate"
        response = admin_client_with_activated_user.patch(url=url)
        assert response.status_code == 200

    def test_change_password(
        self, admin_client_with_activated_user, activated_user, valid_new_password
    ):
        url = f"{ADMIN_USERS_URL}/{activated_user.username}/password"
        body = {"new_password": valid_new_password}
        response = admin_client_with_activated_user.patch(url=url, json=body)
        assert response.status_code == 200

    def test_change_email(
        self, admin_client_with_activated_user, activated_user, new_email
    ):
        url = f"{ADMIN_USERS_URL}/{activated_user.username}/email"
        body = {"new_email": new_email}
        response = admin_client_with_activated_user.patch(url=url, json=body)
        assert response.status_code == 200


class TestFastAPIUsersAuthRoutes:
    @staticmethod
    def _create_token(client, user):
        container = client.app.state.dishka_container
        storage = container.get(ActivationTokenStorage)
        token = generate_activation_token()
        storage.save_activation_token(username=user.username, token=token)
        return token

    def test_register(self, client, valid_password):
        form_data = {
            "username": "username",
            "email": "username@example.com",
            "password": valid_password,
        }
        response = client.post(url=AUTH_REGISTER_URL, data=form_data)
        assert response.status_code == 200
        storage = client.app.state.dishka_container.get(ActivationTokenStorage)
        assert storage.get_activation_token("username") is not None

    def test_register_invalid_email(self, client, valid_password):
        form_data = {
            "username": "username",
            "email": "not-an-email",
            "password": valid_password,
        }
        response = client.post(url=AUTH_REGISTER_URL, data=form_data)
        assert response.status_code == 422

    def test_login(self, user_client, user, valid_password):
        response = user_client.post(
            url=AUTH_LOGIN_URL,
            data={"username": user.username, "password": valid_password},
        )
        assert response.status_code == 200
        token_pair = response.json()
        assert set(token_pair) == {"access_token", "token_type"}
        assert token_pair["access_token"]
        assert token_pair["token_type"] == "bearer"

        refresh_token = response.cookies.get(REFRESH_COOKIE_NAME)
        assert refresh_token
        set_cookie = response.headers["set-cookie"]
        assert "HttpOnly" in set_cookie
        assert "SameSite=strict" in set_cookie
        assert "Path=/auth" in set_cookie
        expected_max_age = int(settings.refresh_token_lifetime.total_seconds())
        assert f"Max-Age={expected_max_age}" in set_cookie

        with app_refresh_token_store(user_client) as refresh_token_store:
            stored_refresh_token = refresh_token_store.get_by_hash(
                RefreshTokenService.hash_token(refresh_token)
            )

        assert stored_refresh_token is not None
        assert stored_refresh_token.username == user.username

    def test_login_invalid_username_returns_404(self, user_client, valid_password):
        response = user_client.post(
            url=AUTH_LOGIN_URL,
            data={"username": "non-existing-user", "password": valid_password},
        )
        assert response.status_code == 404

    def test_refresh(self, client_with_user, user, valid_password):
        _, old_refresh_token = _login(client_with_user, user.username, valid_password)

        response = client_with_user.post(url=AUTH_REFRESH_URL)

        assert response.status_code == 200
        new_token_pair = response.json()
        assert set(new_token_pair) == {"access_token", "token_type"}
        assert new_token_pair["access_token"]
        new_refresh_token = response.cookies.get(REFRESH_COOKIE_NAME)
        assert new_refresh_token and new_refresh_token != old_refresh_token

        client_with_user.cookies.clear()
        client_with_user.cookies.set(REFRESH_COOKIE_NAME, old_refresh_token)
        reuse_response = client_with_user.post(url=AUTH_REFRESH_URL)
        assert reuse_response.status_code == 401
        assert "Max-Age=0" in reuse_response.headers["set-cookie"]

        client_with_user.cookies.set(REFRESH_COOKIE_NAME, new_refresh_token)
        second_response = client_with_user.post(url=AUTH_REFRESH_URL)
        assert second_response.status_code == 200

    def test_refresh_without_cookie_is_rejected(self, client_with_user):
        response = client_with_user.post(url=AUTH_REFRESH_URL)

        assert response.status_code == 401
        assert "Max-Age=0" in response.headers["set-cookie"]

    def test_refresh_cookie_path_includes_root_path(self):
        request = Request({"type": "http", "root_path": "/api"})

        assert _refresh_cookie_path(request) == "/api/auth"

    def test_logout(self, client_with_user, user, valid_password):
        _, refresh_token = _login(client_with_user, user.username, valid_password)

        logout_response = client_with_user.post(url=AUTH_LOGOUT_URL)

        assert logout_response.status_code == 200
        assert "Max-Age=0" in logout_response.headers["set-cookie"]
        client_with_user.cookies.set(REFRESH_COOKIE_NAME, refresh_token)
        refresh_response = client_with_user.post(url=AUTH_REFRESH_URL)
        assert refresh_response.status_code == 401

    def test_logout_without_cookie_still_clears_cookie(self, client):
        response = client.post(url=AUTH_LOGOUT_URL)

        assert response.status_code == 200
        assert "Max-Age=0" in response.headers["set-cookie"]

    def test_login_deactivated_user_rejected(
        self, client_with_deactivated_user, deactivated_user, valid_password
    ):
        form_data = {
            "username": deactivated_user.username,
            "password": valid_password,
        }
        response = client_with_deactivated_user.post(url=AUTH_LOGIN_URL, data=form_data)
        assert response.status_code == 401

    def test_deactivated_user_rejected_on_protected_route(
        self, client_with_deactivated_user_token
    ):
        response = client_with_deactivated_user_token.get(GET_CURRENT_USER_URL)
        assert response.status_code == 401

    def test_activate(self, client_with_deactivated_user, deactivated_user):
        token = self._create_token(
            client=client_with_deactivated_user,
            user=deactivated_user,
        )
        body = {"username": deactivated_user.username, "token": token}
        response = client_with_deactivated_user.post(url=AUTH_ACTIVATE_URL, json=body)
        assert response.status_code == 200
        token_pair = response.json()
        assert set(token_pair) == {"access_token", "token_type"}
        assert token_pair["access_token"]
        assert token_pair["token_type"] == "bearer"
        assert response.cookies.get(REFRESH_COOKIE_NAME)

        me_response = client_with_deactivated_user.get(
            GET_CURRENT_USER_URL,
            headers={"Authorization": f"Bearer {token_pair['access_token']}"},
        )
        assert me_response.status_code == 200

    def test_activate_with_wrong_token(
        self, client_with_deactivated_user, deactivated_user
    ):
        body = {"username": deactivated_user.username, "token": "wrong-token"}
        response = client_with_deactivated_user.post(url=AUTH_ACTIVATE_URL, json=body)
        assert response.status_code == 401

    @pytest.mark.parametrize(
        "body",
        [
            {"username": "alice"},
            {"username": "alice", "token": ""},
        ],
    )
    def test_activate_rejects_invalid_body(self, client, body):
        response = client.post(url=AUTH_ACTIVATE_URL, json=body)
        assert response.status_code == 422

    def test_activation_token_is_single_use(
        self, client_with_deactivated_user, deactivated_user
    ):
        token = self._create_token(
            client=client_with_deactivated_user,
            user=deactivated_user,
        )
        body = {"username": deactivated_user.username, "token": token}
        first = client_with_deactivated_user.post(url=AUTH_ACTIVATE_URL, json=body)
        second = client_with_deactivated_user.post(url=AUTH_ACTIVATE_URL, json=body)
        assert first.status_code == 200
        assert second.status_code == 401

    def test_resend_activation_link(
        self, client_with_deactivated_user, deactivated_user
    ):
        body = {"username": deactivated_user.username}
        response = client_with_deactivated_user.post(
            url=AUTH_RESEND_ACTIVATION_URL, json=body
        )
        assert response.status_code == 200

    def test_resend_activation_link_is_neutral_for_unknown_user(
        self, client_with_deactivated_user
    ):
        response = client_with_deactivated_user.post(
            url=AUTH_RESEND_ACTIVATION_URL, json={"username": "unknown-user"}
        )
        assert response.status_code == 200

    def test_resend_activation_link_is_neutral_for_active_user(
        self, client_with_user, user
    ):
        response = client_with_user.post(
            url=AUTH_RESEND_ACTIVATION_URL, json={"username": user.username}
        )
        assert response.status_code == 200

    def test_resend_activation_link_repeats_are_neutral_and_cooldown(
        self, client_with_deactivated_user, deactivated_user
    ):
        storage = client_with_deactivated_user.app.state.dishka_container.get(
            ActivationTokenStorage
        )
        body = {"username": deactivated_user.username}
        first = client_with_deactivated_user.post(
            url=AUTH_RESEND_ACTIVATION_URL, json=body
        )
        first_token = storage.get_activation_token(deactivated_user.username)
        assert first.status_code == 200
        assert first_token is not None

        second = client_with_deactivated_user.post(
            url=AUTH_RESEND_ACTIVATION_URL, json=body
        )

        assert second.status_code == 200
        assert storage.get_activation_token(deactivated_user.username) == first_token


class TestFastAPIUsersCommandRoutes:
    def test_change_password(
        self, user_client, user, valid_password, valid_new_password
    ):
        body = {
            "username": user.username,
            "old_password": valid_password,
            "new_password": valid_new_password,
        }
        response = user_client.patch(url=CHANGE_PASSWORD_URL, json=body)
        assert response.status_code == 200

    def test_request_email_change(self, user_client, user, new_email):
        response = user_client.patch(
            url=CHANGE_EMAIL_URL, json={"new_email": new_email}
        )
        assert response.status_code == 202
        assert user_client.get(GET_CURRENT_USER_URL).json()["email"] == user.email

    def test_confirm_email_change(self, user_client, user, new_email):
        user_client.patch(url=CHANGE_EMAIL_URL, json={"new_email": new_email})
        code = _email_change_code(user_client, user.username)

        response = user_client.post(url=CONFIRM_EMAIL_CHANGE_URL, json={"code": code})

        assert response.status_code == 200
        assert user_client.get(GET_CURRENT_USER_URL).json()["email"] == new_email


class TestFastAPIUsersQueryRoutes:
    def test_get_me(self, user_client, user):
        response = user_client.get(GET_CURRENT_USER_URL)
        assert response.status_code == 200
        body = response.json()
        assert body["username"] == user.username
        assert set(body) == {"username", "email", "is_active", "is_superuser"}

    def test_public_user_directory_is_not_exposed(self, client_with_user, user):
        assert client_with_user.get("/users").status_code == 404
        assert client_with_user.get(f"/users/{user.username}").status_code == 404


class TestFastAPIUsersSessionRevocation:
    def test_refresh_fails_after_user_changes_password(
        self, user_client, user, valid_password, valid_new_password
    ):
        _login(user_client, user.username, valid_password)

        change_response = user_client.patch(
            url=CHANGE_PASSWORD_URL,
            json={
                "old_password": valid_password,
                "new_password": valid_new_password,
            },
        )
        assert change_response.status_code == 200

        refresh_response = user_client.post(url=AUTH_REFRESH_URL)
        assert refresh_response.status_code == 401

    def test_refresh_fails_after_admin_changes_password(
        self,
        admin_client_with_activated_user,
        activated_user,
        valid_password,
        valid_new_password,
    ):
        _login(
            admin_client_with_activated_user,
            activated_user.username,
            valid_password,
        )

        change_response = admin_client_with_activated_user.patch(
            url=f"{ADMIN_USERS_URL}/{activated_user.username}/password",
            json={"new_password": valid_new_password},
        )
        assert change_response.status_code == 200

        refresh_response = admin_client_with_activated_user.post(url=AUTH_REFRESH_URL)
        assert refresh_response.status_code == 401

    def test_refresh_fails_after_deactivation(
        self, admin_client_with_activated_user, activated_user, valid_password
    ):
        _login(
            admin_client_with_activated_user,
            activated_user.username,
            valid_password,
        )

        deactivate_response = admin_client_with_activated_user.patch(
            url=f"{ADMIN_USERS_URL}/{activated_user.username}/deactivate"
        )
        assert deactivate_response.status_code == 200

        refresh_response = admin_client_with_activated_user.post(url=AUTH_REFRESH_URL)
        assert refresh_response.status_code == 401
