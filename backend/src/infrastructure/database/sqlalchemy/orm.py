"""Aggregates module-owned SQLAlchemy tables and imperative mappings."""

from src.modules.users.adapters.sqlalchemy import orm as users_orm
from src.modules.wishlists.adapters.sqlalchemy import orm as wishlists_orm
from src.shared.infrastructure.sqlalchemy.registry import mapper_registry

_MODULE_MAPPINGS = (users_orm, wishlists_orm)

__all__ = ["mapper_registry", "start_sqlalchemy_mappers"]


def start_sqlalchemy_mappers() -> None:
    if mapper_registry.mappers:
        return
    for module in _MODULE_MAPPINGS:
        module.map_models()
