from src.shared.exceptions import (
    ConflictException,
    Forbidden,
    NotFoundException,
    Unauthorized,
    ValidationException,
)


class InvalidEmail(ValidationException):
    def __init__(self, error_message: str = "Email is invalid"):
        super().__init__(error_message)


class UserNotActive(Unauthorized):
    def __init__(self, username: str):
        super().__init__(
            f"User {username} cannot perform this action because it is not active"
        )


class UserActive(Forbidden):
    def __init__(self, username: str):
        super().__init__(
            f"User {username} cannot perform this action because it is active"
        )


class UserNotFound(NotFoundException):
    def __init__(self, username: str):
        super().__init__(f"User '{username}' not found")


class UserExists(ConflictException):
    def __init__(self, username: str):
        super().__init__(f"User '{username}' exists")


class UserEmailExists(ConflictException):
    def __init__(self, email: str):
        super().__init__(f"User with email '{email}' already exists")


class UserAlreadyActive(ConflictException):
    def __init__(self, username: str):
        super().__init__(f"User '{username}' is already active")


class UserAlreadyDeactivated(ConflictException):
    def __init__(self, username: str):
        super().__init__(f"User {username} is already deactivated")


class SuperuserCannotBeDeactivated(Forbidden):
    def __init__(self, username: str):
        super().__init__(f"User '{username}' is a superuser and cannot be deactivated")
