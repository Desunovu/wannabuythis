from pydantic import BaseModel, ConfigDict, EmailStr, Field


class TokenPairResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True, extra="forbid")

    username: str
    email: str
    is_active: bool
    is_superuser: bool


class AdminUserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True, extra="forbid")

    username: str
    is_active: bool
    is_superuser: bool


class ResendActivationCodeRequest(BaseModel):
    username: str
    password: str


class RefreshTokenRequest(BaseModel):
    refresh_token: str = Field(min_length=1)


class ActivateUserWithCodeRequest(BaseModel):
    username: str
    code: str = Field(pattern=r"^\d{8}$")


class ChangePasswordByUserRequest(BaseModel):
    old_password: str
    new_password: str


class ChangeEmailRequest(BaseModel):
    new_email: EmailStr


class ConfirmEmailChangeRequest(BaseModel):
    code: str = Field(pattern=r"^\d{8}$")


class ChangePasswordWithoutOldPasswordRequest(BaseModel):
    new_password: str
