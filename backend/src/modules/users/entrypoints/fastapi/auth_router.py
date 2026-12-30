from typing import Annotated

from dishka import FromDishka
from dishka.integrations.fastapi import inject_sync
from fastapi import APIRouter, Cookie, Depends, Form, Response
from fastapi.responses import JSONResponse
from fastapi.security import OAuth2PasswordRequestForm
from pydantic import EmailStr
from starlette.requests import Request
from starlette.status import HTTP_200_OK, HTTP_401_UNAUTHORIZED

from src.config import settings
from src.infrastructure.entrypoints.fastapi.limiter import limiter
from src.modules.users.application.commands import (
    ActivateUserWithToken,
    CreateUser,
    GenerateAuthToken,
    RefreshAccessToken,
    ResendActivationToken,
    RevokeRefreshToken,
)
from src.modules.users.entrypoints.fastapi.schemas import (
    AccessTokenResponse,
    ActivateUserRequest,
    ResendActivationRequest,
)
from src.shared.application.mediator import Mediator
from src.shared.exceptions import TokenException

users_auth_router = APIRouter(prefix="/auth", tags=["auth"])

REFRESH_COOKIE_NAME = "wbt_refresh"

RefreshTokenCookie = Annotated[str | None, Cookie(alias=REFRESH_COOKIE_NAME)]


def _refresh_cookie_path(request: Request) -> str:
    # Traefik strips /api and uvicorn runs with --root-path /api, so the cookie
    # path must include root_path to match the URL the browser actually requests.
    root_path = str(request.scope.get("root_path", "")).rstrip("/")
    return f"{root_path}/auth"


def _set_refresh_cookie(
    request: Request, response: Response, refresh_token: str
) -> None:
    response.set_cookie(
        key=REFRESH_COOKIE_NAME,
        value=refresh_token,
        max_age=int(settings.refresh_token_lifetime.total_seconds()),
        path=_refresh_cookie_path(request),
        secure=request.url.scheme == "https",
        httponly=True,
        samesite="strict",
    )


def _clear_refresh_cookie(request: Request, response: Response) -> None:
    response.delete_cookie(
        key=REFRESH_COOKIE_NAME,
        path=_refresh_cookie_path(request),
        secure=request.url.scheme == "https",
        httponly=True,
        samesite="strict",
    )


def _invalid_refresh_response(request: Request) -> JSONResponse:
    response = JSONResponse(
        status_code=HTTP_401_UNAUTHORIZED,
        content={"detail": "Invalid refresh token"},
    )
    _clear_refresh_cookie(request, response)
    return response


@users_auth_router.post("/register", status_code=HTTP_200_OK)
@limiter.limit("5/minute")
@inject_sync
def register(
    request: Request,
    username: Annotated[str, Form()],
    email: Annotated[EmailStr, Form()],
    password: Annotated[str, Form()],
    mediator: FromDishka[Mediator],
):
    mediator.handle(
        CreateUser(
            username=username,
            email=email,
            password=password,
        )
    )


@users_auth_router.post("/login", response_model=AccessTokenResponse)
@limiter.limit("10/minute")
@inject_sync
def login(
    request: Request,
    response: Response,
    form_data: Annotated[OAuth2PasswordRequestForm, Depends()],
    mediator: FromDishka[Mediator],
):
    token_pair = mediator.handle(
        GenerateAuthToken(
            username=form_data.username,
            password=form_data.password,
        )
    )
    _set_refresh_cookie(request, response, token_pair.refresh_token)

    return {
        "access_token": token_pair.access_token,
        "token_type": "bearer",
    }


@users_auth_router.post("/refresh", response_model=AccessTokenResponse)
@limiter.limit("10/minute")
@inject_sync
def refresh_access_token(
    request: Request,
    response: Response,
    mediator: FromDishka[Mediator],
    refresh_token: RefreshTokenCookie = None,
):
    if not refresh_token:
        return _invalid_refresh_response(request)
    try:
        token_pair = mediator.handle(RefreshAccessToken(refresh_token=refresh_token))
    except TokenException:
        return _invalid_refresh_response(request)
    _set_refresh_cookie(request, response, token_pair.refresh_token)

    return {
        "access_token": token_pair.access_token,
        "token_type": "bearer",
    }


@users_auth_router.post("/logout", status_code=HTTP_200_OK)
@limiter.limit("10/minute")
@inject_sync
def logout(
    request: Request,
    response: Response,
    mediator: FromDishka[Mediator],
    refresh_token: RefreshTokenCookie = None,
):
    if refresh_token:
        mediator.handle(RevokeRefreshToken(refresh_token=refresh_token))
    _clear_refresh_cookie(request, response)


@users_auth_router.post(
    "/activate", response_model=AccessTokenResponse, status_code=HTTP_200_OK
)
@limiter.limit("10/minute")
@inject_sync
def activate_user(
    request: Request,
    response: Response,
    body_data: ActivateUserRequest,
    mediator: FromDishka[Mediator],
):
    token_pair = mediator.handle(
        ActivateUserWithToken(username=body_data.username, token=body_data.token)
    )
    _set_refresh_cookie(request, response, token_pair.refresh_token)

    return {
        "access_token": token_pair.access_token,
        "token_type": "bearer",
    }


@users_auth_router.post("/resend-activation", status_code=HTTP_200_OK)
@limiter.limit("3/minute")
@inject_sync
def resend_activation(
    request: Request,
    body_data: ResendActivationRequest,
    mediator: FromDishka[Mediator],
):
    mediator.handle(ResendActivationToken(username=body_data.username))
