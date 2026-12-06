from dishka import Provider, Scope, provide
from fakeredis import FakeRedis

from src.config import settings
from src.infrastructure.cache.redis.activation_code_storage import (
    RedisActivationCodeStorage,
)
from src.infrastructure.cache.redis.email_change_code_storage import (
    RedisEmailChangeCodeStorage,
)
from src.modules.users.ports.activation_code_storage import ActivationCodeStorage
from src.modules.users.ports.email_change_code_storage import EmailChangeCodeStorage
from src.modules.users.ports.notificator import Notificator
from tests.fakes import FakeEmailNotificator


class IntegrationTestInfrastructureProvider(Provider):
    @provide(scope=Scope.APP)
    def get_activation_code_storage(self) -> ActivationCodeStorage:
        return RedisActivationCodeStorage(
            redis_client=FakeRedis(),
            activation_code_lifetime=settings.activation_code_lifetime,
        )

    @provide(scope=Scope.APP)
    def get_email_change_code_storage(self) -> EmailChangeCodeStorage:
        return RedisEmailChangeCodeStorage(
            redis_client=FakeRedis(),
            code_lifetime=settings.email_change_code_lifetime,
        )

    @provide(scope=Scope.APP)
    def get_notificator(self) -> Notificator:
        return FakeEmailNotificator()
