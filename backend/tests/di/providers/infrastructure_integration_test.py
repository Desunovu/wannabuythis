from dishka import Provider, Scope, provide
from fakeredis import FakeRedis

from src.config import settings
from src.modules.users.adapters.redis.activation_token_storage import (
    RedisActivationTokenStorage,
)
from src.modules.users.adapters.redis.email_change_code_storage import (
    RedisEmailChangeCodeStorage,
)
from src.modules.users.ports.activation_token_storage import (
    ActivationTokenStorage,
)
from src.modules.users.ports.email_change_code_storage import EmailChangeCodeStorage
from src.modules.users.ports.notificator import Notificator
from tests.fakes import FakeEmailNotificator


class IntegrationTestInfrastructureProvider(Provider):
    @provide(scope=Scope.APP)
    def get_activation_token_storage(self) -> ActivationTokenStorage:
        return RedisActivationTokenStorage(
            redis_client=FakeRedis(),
            activation_token_lifetime=settings.activation_token_lifetime,
            resend_cooldown=settings.activation_resend_cooldown,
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
