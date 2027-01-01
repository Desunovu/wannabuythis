from dishka import Provider, Scope, provide

from src.modules.users.ports.activation_token_storage import (
    ActivationTokenStorage,
)
from src.modules.users.ports.email_change_code_storage import EmailChangeCodeStorage
from src.modules.users.ports.notificator import Notificator
from src.modules.users.ports.refresh_token_store import RefreshTokenStore
from src.modules.users.ports.user_repository import UserRepository
from src.modules.wishlists.ports.wishlist_repository import WishlistRepository
from src.shared.application.uow import UnitOfWork
from tests.fakes import (
    FakeActivationTokenStorage,
    FakeEmailChangeCodeStorage,
    FakeEmailNotificator,
    FakeRefreshTokenStore,
    FakeUnitOfWork,
    FakeUserRepository,
    FakeWishlistRepository,
)


class UnitTestInfrastructureProvider(Provider):
    @provide(scope=Scope.REQUEST)
    def get_user_repository(self, uow: UnitOfWork) -> UserRepository:
        return FakeUserRepository(uow)

    @provide(scope=Scope.REQUEST)
    def get_wishlist_repository(self, uow: UnitOfWork) -> WishlistRepository:
        return FakeWishlistRepository(uow)

    @provide(scope=Scope.REQUEST)
    def get_uow(self) -> UnitOfWork:
        return FakeUnitOfWork()

    @provide(scope=Scope.REQUEST)
    def get_refresh_token_store(self) -> RefreshTokenStore:
        return FakeRefreshTokenStore()

    @provide(scope=Scope.APP)
    def get_activation_token_storage(self) -> ActivationTokenStorage:
        return FakeActivationTokenStorage()

    @provide(scope=Scope.APP)
    def get_email_change_code_storage(self) -> EmailChangeCodeStorage:
        return FakeEmailChangeCodeStorage()

    @provide(scope=Scope.APP)
    def get_notificator(self) -> Notificator:
        return FakeEmailNotificator()
