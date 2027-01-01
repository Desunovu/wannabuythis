from sqlalchemy.orm import Session

from src.shared.application.uow import UnitOfWork


class SQLAlchemyUnitOfWork(UnitOfWork):
    """Transaction boundary over a request-scoped Session."""

    def __init__(self, session: Session):
        super().__init__()
        self.session = session

    def _commit(self):
        self.session.commit()

    def _rollback(self):
        self.session.rollback()
