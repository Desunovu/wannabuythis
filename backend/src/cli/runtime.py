from collections.abc import Iterator
from contextlib import contextmanager

from dishka import Container
from sqlalchemy.orm import clear_mappers

from src.config import settings
from src.infrastructure.database.sqlalchemy.orm import start_sqlalchemy_mappers
from src.infrastructure.di.container import (
    create_development_container,
    create_production_container,
)


def build_container() -> Container:
    if settings.is_production:
        return create_production_container()
    return create_development_container()


@contextmanager
def command_scope() -> Iterator[Container]:
    """Open a request-scoped container for a single CLI command."""
    start_sqlalchemy_mappers()
    container = build_container()
    try:
        with container() as request_container:
            yield request_container
    finally:
        container.close()
        clear_mappers()
