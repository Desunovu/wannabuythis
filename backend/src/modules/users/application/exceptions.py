from src.shared.exceptions import ValidationException, VerificationException


class ActivationTokenVerificationError(VerificationException):
    def __init__(self, error_message: str = "Activation token does not match"):
        super().__init__(error_message)


class CodeVerificationError(VerificationException):
    def __init__(self, error_message: str = "Code does not match"):
        super().__init__(error_message)


class PasswordValidationError(ValidationException):
    def __init__(self, error_message: str = "Password validation failed"):
        super().__init__(error_message)


class PasswordVerificationError(VerificationException):
    def __init__(self, error_message: str = "Password does not match"):
        super().__init__(error_message)
