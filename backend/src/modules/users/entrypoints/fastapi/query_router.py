from dishka.integrations.fastapi import inject_sync
from fastapi import APIRouter
from starlette.requests import Request

from src.infrastructure.entrypoints.fastapi.dependencies import CurrentUserDependency
from src.infrastructure.entrypoints.fastapi.limiter import limiter
from src.modules.users.entrypoints.fastapi.schemas import UserResponse

users_query_router = APIRouter(prefix="/users", tags=["user_queries"])


@users_query_router.get("/me", response_model=UserResponse)
@limiter.limit("120/minute")
@inject_sync
def get_me(request: Request, current_user: CurrentUserDependency):
    return UserResponse.model_validate(current_user)
