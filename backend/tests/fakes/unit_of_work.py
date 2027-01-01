from src.shared.application.uow import UnitOfWork


class FakeUnitOfWork(UnitOfWork):
    """In-memory unit of work for unit tests."""

    def _commit(self):
        pass

    def _rollback(self):
        pass
