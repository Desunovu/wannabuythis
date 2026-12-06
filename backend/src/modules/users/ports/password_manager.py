import abc


class PasswordManager(abc.ABC):
    @abc.abstractmethod
    def assert_password_valid(self, password: str, user_inputs: list | None = None): ...

    @abc.abstractmethod
    def assert_passwords_match(self, password: str, password_hash: str): ...

    @abc.abstractmethod
    def hash_password(self, password: str) -> str: ...

    @abc.abstractmethod
    def verify_password(self, password: str, password_hash: str) -> bool: ...
