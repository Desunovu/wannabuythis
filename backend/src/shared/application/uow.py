import abc
from collections.abc import Iterable
from typing import Any

from src.shared.ports.repository import BaseRepository


class UnitOfWork(abc.ABC):
    def __init__(self):
        self._repositories: list[BaseRepository[Any]] = []

    def register_repository(self, repository: BaseRepository[Any]) -> None:
        self._repositories.append(repository)

    @property
    def aggregate_repositories(self) -> Iterable[BaseRepository[Any]]:
        """Repositories whose aggregate events are collected."""
        return tuple(self._repositories)

    @abc.abstractmethod
    def _commit(self): ...

    def commit(self):
        self._commit()

    def collect_new_events(self):
        for repository in self._repositories:
            for aggregate in repository.tracked_aggregates():
                while aggregate.events:
                    yield aggregate.events.pop(0)

    @abc.abstractmethod
    def _rollback(self): ...

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc_val, exc_tb):
        # A completed commit makes this a no-op; uncommitted changes are discarded.
        self._rollback()
