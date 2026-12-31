from dishka import Provider, Scope, alias, provide
from sqlalchemy.orm import Session

from src.modules.users.application.authenticator import UserAuthenticator
from src.modules.users.application.refresh_token_service import RefreshTokenService
from src.shared.ports.access_token_authenticator import AccessTokenAuthenticator


class UsersProvider(Provider):
    @provide(scope=Scope.REQUEST)
    def get_user_authenticator(self, session: Session) -> UserAuthenticator:
        return UserAuthenticator(session)

    access_token_authenticator = alias(
        source=UserAuthenticator,
        provides=AccessTokenAuthenticator,
    )

    @provide(scope=Scope.APP)
    def get_refresh_token_service(self) -> RefreshTokenService:
        return RefreshTokenService()
