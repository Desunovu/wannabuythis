class ApplicationException(Exception):
    pass


class NotFoundException(ApplicationException):
    pass


class ConflictException(ApplicationException):
    pass


class ValidationException(ApplicationException):
    pass


class VerificationException(ApplicationException):
    pass


class Unauthorized(ApplicationException):
    pass


class Forbidden(ApplicationException):
    pass


class TokenException(Unauthorized):
    def __init__(self, message: str):
        super().__init__(message)


class InvalidUsername(ValidationException):
    def __init__(self, error_message: str = "Username is invalid"):
        super().__init__(error_message)
