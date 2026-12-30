import abc
from collections.abc import Hashable, Iterable
from typing import final

from src.shared.domain.aggregates import AggregateRoot


class BaseRepository[T: AggregateRoot](abc.ABC):
    def __init__(self):
        self._seen: dict[Hashable, T] = {}

    @abc.abstractmethod
    def _get(self, identifier, /, *, for_update: bool = True) -> T: ...

    @abc.abstractmethod
    def _identity(self, item: T) -> Hashable: ...

    @final
    def get(self, identifier) -> T:
        """Load an aggregate for modification; implementations may lock its row."""
        return self._track(self._get(identifier, for_update=True))

    @final
    def get_readonly(self, identifier) -> T:
        """Load an aggregate without locking; for checks that do not modify it."""
        return self._track(self._get(identifier, for_update=False))

    def tracked_aggregates(self) -> Iterable[T]:
        return tuple(self._seen.values())

    def _track(self, item: T) -> T:
        self._seen[self._identity(item)] = item
        return item

    @abc.abstractmethod
    def _add(self, item: T, /): ...

    @final
    def add(self, item: T):
        self._add(item)
        self._track(item)
