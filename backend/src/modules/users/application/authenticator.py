from sqlalchemy.orm import Session

from src.modules.users.domain.exceptions import UserNotActive
from src.modules.users.domain.model import User
from src.modules.users.queries import user_queries
from src.shared.application.access_tokens import decode_token
from src.shared.domain.username import Username


class UserAuthenticator:
    def __init__(self, session: Session):
        self._session = session

    def get_user(self, token: str) -> User:
        payload = decode_token(token)
        user = user_queries.get_user_by_username(
            session=self._session, username=payload.username
        )
        if not user.is_active:
            raise UserNotActive(username=payload.username)
        return user

    def get_username(self, token: str) -> Username:
        return self.get_user(token).username
