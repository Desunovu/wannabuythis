from tests.fakes.code_storage import (
    FakeActivationTokenStorage,
    FakeEmailChangeCodeStorage,
)
from tests.fakes.notificator import FakeEmailNotificator
from tests.fakes.refresh_token_store import FakeRefreshTokenStore
from tests.fakes.unit_of_work import FakeUnitOfWork
from tests.fakes.user_repository import FakeUserRepository
from tests.fakes.wishlist_repository import FakeWishlistRepository

__all__ = [
    "FakeActivationTokenStorage",
    "FakeEmailChangeCodeStorage",
    "FakeEmailNotificator",
    "FakeRefreshTokenStore",
    "FakeUnitOfWork",
    "FakeUserRepository",
    "FakeWishlistRepository",
]
