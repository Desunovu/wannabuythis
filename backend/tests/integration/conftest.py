import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session, clear_mappers, sessionmaker

from src.infrastructure.database.sqlalchemy.orm import (
    start_sqlalchemy_mappers,
)
from src.infrastructure.entrypoints.fastapi.app import create_app
from src.modules.users.ports.refresh_token_store import RefreshTokenStore
from src.modules.users.ports.user_repository import UserRepository
from src.modules.wishlists.domain.model import Wishlist
from src.modules.wishlists.ports.wishlist_repository import WishlistRepository
from src.shared.application.uow import UnitOfWork
from src.shared.infrastructure.fastapi.limiter import limiter
from tests.di.container import create_integration_test_container
from tests.integration.helpers import (
    add_authorization_header_to_client,
    add_user_to_db,
    add_wishlist_to_db,
)


@pytest.fixture
def integration_test_container():
    start_sqlalchemy_mappers()
    container = create_integration_test_container()
    with container() as request_container:
        yield request_container
    container.close()
    clear_mappers()


@pytest.fixture
def sqlalchemy_uow(integration_test_container) -> UnitOfWork:
    return integration_test_container.get(UnitOfWork)


@pytest.fixture
def user_repository(integration_test_container) -> UserRepository:
    return integration_test_container.get(UserRepository)


@pytest.fixture
def wishlist_repository(integration_test_container) -> WishlistRepository:
    return integration_test_container.get(WishlistRepository)


@pytest.fixture
def refresh_token_store(integration_test_container) -> RefreshTokenStore:
    return integration_test_container.get(RefreshTokenStore)


@pytest.fixture
def db_session(integration_test_container) -> Session:
    """Session bound to the same test database as sqlalchemy_uow."""
    return integration_test_container.get(Session)


@pytest.fixture
def fresh_db_session(integration_test_container) -> Session:
    """A new session with an empty identity map, like a new request."""
    session = integration_test_container.get(sessionmaker)()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture
def persisted_wishlist(
    sqlalchemy_uow, user_repository, wishlist_repository, user, populated_wishlist
) -> Wishlist:
    """A populated wishlist stored in the test database."""
    with sqlalchemy_uow:
        user_repository.add(user)
        wishlist_repository.add(populated_wishlist)
        sqlalchemy_uow.commit()
    return populated_wishlist


@pytest.fixture
def prepare_mappers():
    start_sqlalchemy_mappers()
    yield
    clear_mappers()


@pytest.fixture(autouse=True)
def reset_rate_limiter():
    """Clear the limiter's counters, which live in a module-level singleton.

    TestClient always reports the same remote address, so limits would
    otherwise leak between tests.
    """
    limiter.reset()


@pytest.fixture
def fastapi_app_with_test_database():
    test_container = create_integration_test_container()
    app = create_app(container=test_container)

    yield app

    test_container.close()


@pytest.fixture
def client(fastapi_app_with_test_database) -> TestClient:
    with TestClient(fastapi_app_with_test_database) as test_client:
        yield test_client


@pytest.fixture
def user_client(client: TestClient, user) -> TestClient:
    """Test client with a signed-in user."""
    add_user_to_db(client, user)
    add_authorization_header_to_client(client, user)
    return client


@pytest.fixture
def admin_client(client: TestClient, admin_user) -> TestClient:
    """Test client with a signed-in admin."""
    add_user_to_db(client, admin_user)
    add_authorization_header_to_client(client, admin_user)
    return client


@pytest.fixture
def second_user_client(client: TestClient, second_user) -> TestClient:
    """Test client with a signed-in second user."""
    add_user_to_db(client, second_user)
    add_authorization_header_to_client(client, second_user)
    return client


@pytest.fixture
def client_with_user(client: TestClient, user) -> TestClient:
    """Test client containing a user in the database."""
    add_user_to_db(client, user)
    return client


@pytest.fixture
def client_with_populated_wishlist(
    client_with_user: TestClient, populated_wishlist
) -> TestClient:
    """Test client containing a user and their populated wishlist in the database."""
    add_wishlist_to_db(client_with_user, populated_wishlist)
    return client_with_user


@pytest.fixture
def client_with_public_wishlist(
    client_with_user: TestClient, public_wishlist
) -> TestClient:
    """Test client containing a user and their public wishlist in the database."""
    add_wishlist_to_db(client_with_user, public_wishlist)
    return client_with_user


@pytest.fixture
def client_with_archived_wishlist(
    client_with_user: TestClient, archived_wishlist
) -> TestClient:
    """Test client containing a user and their archived wishlist in the database."""
    add_wishlist_to_db(client_with_user, archived_wishlist)
    return client_with_user


@pytest.fixture
def user_client_with_populated_wishlist(
    user_client: TestClient, populated_wishlist
) -> TestClient:
    """Test client with a signed-in user containing their populated wishlist in the database."""
    add_wishlist_to_db(user_client, populated_wishlist)
    return user_client


@pytest.fixture
def user_client_with_archived_wishlist(
    user_client: TestClient, archived_wishlist
) -> TestClient:
    """Test client with a signed-in user containing their archived wishlist in the database."""
    add_wishlist_to_db(user_client, archived_wishlist)
    return user_client


@pytest.fixture
def admin_client_with_deactivated_user(
    admin_client: TestClient, deactivated_user
) -> TestClient:
    """Test client with a signed-in admin containing a deactivated user in the database."""
    add_user_to_db(admin_client, deactivated_user)
    return admin_client


@pytest.fixture
def admin_client_with_activated_user(
    admin_client: TestClient, activated_user
) -> TestClient:
    """Test client with a signed-in admin containing an activated user in the database."""
    add_user_to_db(admin_client, activated_user)
    return admin_client


@pytest.fixture
def client_with_deactivated_user(client: TestClient, deactivated_user) -> TestClient:
    """Test client containing a deactivated user in the database."""
    add_user_to_db(client, deactivated_user)
    return client


@pytest.fixture
def client_with_deactivated_user_token(
    client_with_deactivated_user, deactivated_user
) -> TestClient:
    """Test client bearing a token issued to a deactivated user."""
    add_authorization_header_to_client(client_with_deactivated_user, deactivated_user)
    return client_with_deactivated_user
