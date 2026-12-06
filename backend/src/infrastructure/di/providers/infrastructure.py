import redis
from dishka import Provider, Scope, provide
from sqlalchemy.orm import Session

from src.config import settings
from src.infrastructure.cache.redis.activation_code_storage import (
    RedisActivationCodeStorage,
)
from src.infrastructure.cache.redis.email_change_code_storage import (
    RedisEmailChangeCodeStorage,
)
from src.infrastructure.database.sqlalchemy.repositories.refresh_token_store import (
    SQLAlchemyRefreshTokenStore,
)
from src.infrastructure.database.sqlalchemy.unit_of_work import SQLAlchemyUnitOfWork
from src.infrastructure.security.password_manager import Argon2PasswordManager
from src.modules.users.ports.password_manager import PasswordManager
from src.modules.users.ports.refresh_token_store import RefreshTokenStore
from src.shared.application.uow import UnitOfWork
from src.shared.ports.activation_code_storage import ActivationCodeStorage
from src.shared.ports.email_change_code_storage import EmailChangeCodeStorage
from src.shared.utils.auth.token_manager import JWTManager, TokenManager
from src.shared.utils.generators.uuid_generator import (
    DefaultUUIDGenerator,
    UUIDGenerator,
)
from src.shared.utils.notifications.notificator import EmailNotificator, Notificator
from src.shared.utils.verification_codes.verification_code_generator import (
    RandomVerificationCodeGenerator,
    VerificationCodeGenerator,
)


class InfrastructureProvider(Provider):
    @provide(scope=Scope.REQUEST)
    def get_uow(self, session: Session) -> UnitOfWork:
        return SQLAlchemyUnitOfWork(session)

    @provide(scope=Scope.REQUEST)
    def get_refresh_token_store(self, session: Session) -> RefreshTokenStore:
        return SQLAlchemyRefreshTokenStore(session)

    @provide(scope=Scope.APP)
    def get_password_manager(self) -> PasswordManager:
        return Argon2PasswordManager()

    @provide(scope=Scope.APP)
    def get_token_manager(self) -> TokenManager:
        return JWTManager(settings=settings)

    @provide(scope=Scope.APP)
    def get_uuid_generator(self) -> UUIDGenerator:
        return DefaultUUIDGenerator()

    @provide(scope=Scope.APP)
    def get_verification_code_generator(self) -> VerificationCodeGenerator:
        return RandomVerificationCodeGenerator()

    @provide(scope=Scope.APP)
    def get_redis_client(self) -> redis.Redis:
        return redis.Redis(
            host=settings.redis_host,
            port=settings.redis_port,
            db=settings.redis_activation_codes_db,
            password=settings.redis_password,
        )

    @provide(scope=Scope.APP)
    def get_activation_code_storage(
        self, redis_client: redis.Redis
    ) -> ActivationCodeStorage:
        return RedisActivationCodeStorage(
            redis_client=redis_client,
            activation_code_lifetime=settings.activation_code_lifetime,
        )

    @provide(scope=Scope.APP)
    def get_email_change_code_storage(
        self, redis_client: redis.Redis
    ) -> EmailChangeCodeStorage:
        return RedisEmailChangeCodeStorage(
            redis_client=redis_client,
            code_lifetime=settings.email_change_code_lifetime,
        )

    @provide(scope=Scope.APP)
    def get_notificator(self) -> Notificator:
        return EmailNotificator(settings=settings)
