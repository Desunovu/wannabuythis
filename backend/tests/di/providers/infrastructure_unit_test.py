from dishka import Provider, Scope, provide

from src.modules.users.ports.activation_code_storage import ActivationCodeStorage
from src.modules.users.ports.email_change_code_storage import EmailChangeCodeStorage
from src.modules.users.ports.notificator import Notificator
from src.modules.users.ports.refresh_token_store import RefreshTokenStore
from src.shared.application.uow import UnitOfWork
from tests.fakes import (
    FakeActivationCodeStorage,
    FakeEmailChangeCodeStorage,
    FakeEmailNotificator,
    FakeRefreshTokenStore,
    FakeUnitOfWork,
)


class UnitTestInfrastructureProvider(Provider):
    @provide(scope=Scope.REQUEST)
    def get_uow(self) -> UnitOfWork:
        return FakeUnitOfWork()

    @provide(scope=Scope.REQUEST)
    def get_refresh_token_store(self) -> RefreshTokenStore:
        return FakeRefreshTokenStore()

    @provide(scope=Scope.APP)
    def get_activation_code_storage(self) -> ActivationCodeStorage:
        return FakeActivationCodeStorage()

    @provide(scope=Scope.APP)
    def get_email_change_code_storage(self) -> EmailChangeCodeStorage:
        return FakeEmailChangeCodeStorage()

    @provide(scope=Scope.APP)
    def get_notificator(self) -> Notificator:
        return FakeEmailNotificator()
