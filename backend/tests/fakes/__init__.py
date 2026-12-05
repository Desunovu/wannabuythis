from tests.fakes.code_storage import (
    FakeActivationCodeStorage,
    FakeEmailChangeCodeStorage,
)
from tests.fakes.notificator import FakeEmailNotificator
from tests.fakes.refresh_token_store import FakeRefreshTokenStore
from tests.fakes.unit_of_work import FakeUnitOfWork
from tests.fakes.user_repository import FakeUserRepository
from tests.fakes.wishlist_repository import FakeWishlistRepository

__all__ = [
    "FakeActivationCodeStorage",
    "FakeEmailChangeCodeStorage",
    "FakeEmailNotificator",
    "FakeRefreshTokenStore",
    "FakeUnitOfWork",
    "FakeUserRepository",
    "FakeWishlistRepository",
]
