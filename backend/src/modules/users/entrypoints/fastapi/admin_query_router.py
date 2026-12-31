from typing import Annotated

from dishka.integrations.fastapi import FromDishka, inject_sync
from fastapi import APIRouter, Query
from sqlalchemy.orm import Session
from starlette.requests import Request

from src.config import settings
from src.modules.users.entrypoints.fastapi.dependencies import (
    CurrentAdminDependency,
)
from src.modules.users.entrypoints.fastapi.schemas import AdminUserResponse
from src.modules.users.queries import user_queries
from src.shared.infrastructure.fastapi.limiter import limiter

users_admin_query_router = APIRouter(prefix="/admin/users", tags=["admin_user_queries"])

DEFAULT_PAGE_SIZE = settings.users_pagination_default_size

PaginationLimit = Annotated[
    int,
    Query(
        ge=1,
        le=settings.users_pagination_max_size,
        description="Maximum number of users to return",
    ),
]
PaginationOffset = Annotated[
    int,
    Query(ge=0, description="Number of users to skip"),
]


@users_admin_query_router.get("", response_model=list[AdminUserResponse])
@limiter.limit("60/minute")
@inject_sync
def get_users(
    request: Request,
    _admin: CurrentAdminDependency,
    session: FromDishka[Session],
    limit: PaginationLimit = DEFAULT_PAGE_SIZE,
    offset: PaginationOffset = 0,
) -> list[AdminUserResponse]:
    users = user_queries.get_all_users(session=session, limit=limit, offset=offset)

    return [AdminUserResponse.model_validate(user) for user in users]
