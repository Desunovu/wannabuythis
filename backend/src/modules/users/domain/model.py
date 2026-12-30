from dataclasses import dataclass, field

from src.modules.users.domain.email import Email
from src.modules.users.domain.events import (
    EmailChanged,
    PasswordChanged,
    UserActivated,
    UserCreated,
    UserDeactivated,
)
from src.modules.users.domain.exceptions import (
    SuperuserCannotBeDeactivated,
    UserAlreadyActive,
    UserAlreadyDeactivated,
)
from src.shared.domain.aggregates import AggregateRoot
from src.shared.domain.username import Username


@dataclass(kw_only=True, unsafe_hash=True)
class User(AggregateRoot):
    username: Username
    email: Email
    password_hash: str
    is_active: bool = field(default=False)
    is_superuser: bool = field(default=False)

    def __post_init__(self):
        self.username = Username(self.username)
        self.email = Email(self.email)
        self._add_event(UserCreated(username=self.username, email=self.email))

    def change_password_hash(self, password_hash: str):
        """Setter for password hash"""
        self.password_hash = password_hash
        self._add_event(PasswordChanged(self.username))

    def change_email(self, email: str):
        self.email = Email(email)
        self._add_event(EmailChanged(self.username))

    def activate(self):
        if self.is_active:
            raise UserAlreadyActive(self.username)
        self.is_active = True
        self._add_event(UserActivated(self.username))

    def deactivate(self):
        if self.is_superuser:
            raise SuperuserCannotBeDeactivated(self.username)
        if not self.is_active:
            raise UserAlreadyDeactivated(self.username)
        self.is_active = False
        self._add_event(UserDeactivated(self.username))
