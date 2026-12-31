from dishka.integrations.fastapi import inject_sync
from fastapi import APIRouter
from starlette.requests import Request

from src.modules.users.entrypoints.fastapi.dependencies import (
    CurrentUserDependency,
)
from src.modules.users.entrypoints.fastapi.schemas import UserResponse
from src.shared.infrastructure.fastapi.limiter import limiter

users_query_router = APIRouter(prefix="/users", tags=["user_queries"])


@users_query_router.get("/me", response_model=UserResponse)
@limiter.limit("120/minute")
@inject_sync
def get_me(request: Request, current_user: CurrentUserDependency):
    return UserResponse.model_validate(current_user)
