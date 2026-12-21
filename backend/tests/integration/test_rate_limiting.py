from fastapi.testclient import TestClient

from tests.integration.helpers import (
    add_authorization_header_to_client,
    add_user_to_db,
)

LOGIN_URL = "/auth/login"
ADMIN_USERS_URL = "/admin/users"
ME_URL = "/users/me"

LOGIN_LIMIT = 10  # mirrors the limit on LOGIN_URL
READ_LIMIT = 60  # mirrors the limit on ADMIN_USERS_URL
ME_LIMIT = 120  # mirrors the limit on ME_URL


class TestRateLimiting:
    def test_login_is_rate_limited(self, client: TestClient):
        codes = [
            client.post(
                LOGIN_URL, data={"username": "nobody", "password": "secret"}
            ).status_code
            for _ in range(LOGIN_LIMIT + 1)
        ]

        assert codes[-1] == 429
        assert set(codes[:-1]) == {404}

    def test_admin_user_list_is_rate_limited(self, admin_client: TestClient):
        codes = [
            admin_client.get(ADMIN_USERS_URL).status_code for _ in range(READ_LIMIT + 1)
        ]

        assert codes[-1] == 429
        assert set(codes[:-1]) == {200}

    def test_current_user_route_is_rate_limited(self, user_client: TestClient):
        codes = [user_client.get(ME_URL).status_code for _ in range(ME_LIMIT + 1)]

        assert set(codes[:-1]) == {200}
        assert codes[-1] == 429

    def test_limit_is_not_shared_between_users(
        self, client: TestClient, user, second_user
    ):
        add_user_to_db(client, user)
        add_user_to_db(client, second_user)

        codes = []
        for _ in range(ME_LIMIT):
            for current_user in (user, second_user):
                add_authorization_header_to_client(client, current_user)
                codes.append(client.get(ME_URL).status_code)

        assert set(codes) == {200}
