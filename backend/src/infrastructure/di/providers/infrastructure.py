import redis
from dishka import Provider, Scope, alias, provide
from sqlalchemy.orm import Session

from src.config import settings
from src.infrastructure.database.sqlalchemy.unit_of_work import SQLAlchemyUnitOfWork
from src.infrastructure.notifications.email_notificator import EmailNotificator
from src.modules.users.adapters.redis.activation_token_storage import (
    RedisActivationTokenStorage,
)
from src.modules.users.adapters.redis.email_change_code_storage import (
    RedisEmailChangeCodeStorage,
)
from src.modules.users.adapters.sqlalchemy.refresh_token_store import (
    SQLAlchemyRefreshTokenStore,
)
from src.modules.users.adapters.sqlalchemy.user_repository import (
    SQLAlchemyUserRepository,
)
from src.modules.users.application.password_manager import PasswordManager
from src.modules.users.ports.activation_token_storage import ActivationTokenStorage
from src.modules.users.ports.email_change_code_storage import EmailChangeCodeStorage
from src.modules.users.ports.notificator import Notificator
from src.modules.users.ports.refresh_token_store import RefreshTokenStore
from src.modules.users.ports.user_repository import UserRepository
from src.modules.wishlists.adapters.sqlalchemy.wishlist_repository import (
    SQLAlchemyWishlistRepository,
)
from src.modules.wishlists.ports.owner_repository import OwnerRepository
from src.modules.wishlists.ports.wishlist_repository import WishlistRepository
from src.shared.application.uow import UnitOfWork


class InfrastructureProvider(Provider):
    @provide(scope=Scope.REQUEST)
    def get_user_repository(self, session: Session, uow: UnitOfWork) -> UserRepository:
        return SQLAlchemyUserRepository(session, uow)

    @provide(scope=Scope.REQUEST)
    def get_wishlist_repository(
        self, session: Session, uow: UnitOfWork
    ) -> WishlistRepository:
        return SQLAlchemyWishlistRepository(session, uow)

    owner_repository = alias(source=UserRepository, provides=OwnerRepository)

    @provide(scope=Scope.REQUEST)
    def get_uow(self, session: Session) -> UnitOfWork:
        return SQLAlchemyUnitOfWork(session)

    @provide(scope=Scope.REQUEST)
    def get_refresh_token_store(self, session: Session) -> RefreshTokenStore:
        return SQLAlchemyRefreshTokenStore(session)

    @provide(scope=Scope.APP)
    def get_password_manager(self) -> PasswordManager:
        return PasswordManager()

    @provide(scope=Scope.APP)
    def get_redis_client(self) -> redis.Redis:
        return redis.Redis(
            host=settings.redis_host,
            port=settings.redis_port,
            db=settings.redis_activation_tokens_db,
            password=settings.redis_password,
        )

    @provide(scope=Scope.APP)
    def get_activation_token_storage(
        self, redis_client: redis.Redis
    ) -> ActivationTokenStorage:
        return RedisActivationTokenStorage(
            redis_client=redis_client,
            activation_token_lifetime=settings.activation_token_lifetime,
            resend_cooldown=settings.activation_resend_cooldown,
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
        return EmailNotificator()
