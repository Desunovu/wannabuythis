from dataclasses import dataclass

from src.modules.users.domain.email import Email
from src.shared.domain.events import DomainEvent


@dataclass
class UserCreated(DomainEvent):
    username: str
    email: Email


@dataclass
class PasswordChanged(DomainEvent):
    username: str


@dataclass
class EmailChanged(DomainEvent):
    username: str


@dataclass
class UserActivated(DomainEvent):
    username: str


@dataclass
class UserDeactivated(DomainEvent):
    username: str
