from sqlalchemy.orm import Session

from src.modules.users.domain.exceptions import UserNotFound
from src.modules.users.domain.model import User
from src.modules.users.ports.user_repository import UserRepository
from src.shared.application.uow import UnitOfWork


class SQLAlchemyUserRepository(UserRepository):
    def __init__(self, session: Session, uow: UnitOfWork):
        super().__init__(uow)
        self.session = session

    def _get_by_username(self, username: str, *, for_update: bool = True) -> User:
        query = self.session.query(User).filter_by(username=username)
        if for_update:
            query = query.with_for_update().populate_existing()
        user = query.first()
        if not user:
            raise UserNotFound(username=username)
        return user

    def _username_exists(self, username: str) -> bool:
        return self.session.query(User).filter_by(username=username).first() is not None

    def _email_exists(self, email: str) -> bool:
        return self.session.query(User).filter_by(email=email).first() is not None

    def _add(self, user: User):
        self.session.add(user)
