import random
from typing import Annotated, NoReturn
from uuid import uuid4

import typer
from sqlalchemy.exc import OperationalError, SQLAlchemyError

from src.cli.runtime import command_scope
from src.config import settings
from src.modules.users.application.password_manager import PasswordManager
from src.modules.users.domain.email import Email
from src.modules.users.domain.exceptions import UserExists
from src.modules.users.domain.model import User
from src.modules.users.ports.user_repository import UserRepository
from src.modules.wishlists.domain.model import (
    MeasurementUnit,
    Priority,
    Wishlist,
    WishlistItem,
)
from src.modules.wishlists.domain.names import WishlistItemName, WishlistName
from src.modules.wishlists.ports.wishlist_repository import WishlistRepository
from src.shared.application.uow import UnitOfWork
from src.shared.domain.username import Username

DEV_SEED_PASSWORD = "DevPassword123!"
DEV_ADMIN_USERNAME = "devadmin"
DEV_USERNAME_PREFIX = "devuser"
DEV_EMAIL_DOMAIN = "example.com"

WISHLIST_NAMES = (
    "Birthday",
    "New apartment",
    "Winter holidays",
    "Camping trip",
    "Home office",
    "Kitchen upgrade",
    "Garden",
    "Travel",
    "Hobby",
    "Books",
)
ITEM_NAMES = (
    "Coffee machine",
    "Noise-cancelling headphones",
    "Backpack",
    "Desk lamp",
    "Yoga mat",
    "Mechanical keyboard",
    "Water bottle",
    "Running shoes",
    "Tool set",
    "Board game",
    "Blender",
    "Camping tent",
    "Winter jacket",
    "Smart watch",
    "Cookbook",
    "Plant pot",
    "USB-C hub",
    "Bike helmet",
)
MEASUREMENT_UNITS = tuple(MeasurementUnit)
PRIORITIES = tuple(Priority)


def _account_usernames(user_count: int) -> list[str]:
    """Admin login followed by the requested numbered regular user logins."""
    regular_users = [
        f"{DEV_USERNAME_PREFIX}{index:02d}" for index in range(1, user_count + 1)
    ]
    return [DEV_ADMIN_USERNAME, *regular_users]


def _seed_development_data(
    uow: UnitOfWork,
    user_repository: UserRepository,
    wishlist_repository: WishlistRepository,
    password_manager: PasswordManager,
    user_count: int,
) -> None:
    """Create only missing accounts; existing logins are left untouched."""
    password_hash = password_manager.hash_password(DEV_SEED_PASSWORD)

    with uow:
        for username in _account_usernames(user_count):
            _create_account_if_missing(
                user_repository=user_repository,
                wishlist_repository=wishlist_repository,
                username=username,
                is_superuser=username == DEV_ADMIN_USERNAME,
                password_hash=password_hash,
            )
        uow.commit()


def _create_account_if_missing(
    *,
    user_repository: UserRepository,
    wishlist_repository: WishlistRepository,
    username: str,
    is_superuser: bool,
    password_hash: str,
) -> None:
    try:
        user_repository.assert_user_does_not_exist(username)
    except UserExists:
        return

    user = User(
        username=Username(username),
        email=Email(f"{username}@{DEV_EMAIL_DOMAIN}"),
        password_hash=password_hash,
        is_active=True,
        is_superuser=is_superuser,
    )
    user_repository.add(user)

    wishlist_names = random.sample(WISHLIST_NAMES, k=random.randint(1, 3))
    for index, name in enumerate(wishlist_names):
        wishlist_repository.add(
            _build_wishlist(user=user, name=name, is_primary=index == 0)
        )


def _build_wishlist(*, user: User, name: str, is_primary: bool) -> Wishlist:
    """The primary wishlist is public, populated, and unarchived; the rest are random."""
    wishlist = Wishlist(
        uuid=uuid4(),
        owner_username=user.username,
        name=WishlistName(name),
        items=[],
        is_public=is_primary or random.random() < 0.5,
    )
    item_count = random.randint(3, 6) if is_primary else random.randint(0, 6)
    for item_name in random.sample(ITEM_NAMES, k=item_count):
        wishlist.add_item(
            WishlistItem(
                uuid=uuid4(),
                wishlist_uuid=wishlist.uuid,
                name=WishlistItemName(item_name),
                quantity=random.randint(1, 5),
                measurement_unit=random.choice(MEASUREMENT_UNITS),
                priority=random.choice(PRIORITIES),
                is_purchased=random.random() < 0.3,
            )
        )
    if not is_primary and random.random() < 0.2:
        wishlist.archive()
    return wishlist


def _fail(message: str) -> NoReturn:
    typer.secho(f"Error: {message}", fg=typer.colors.RED, err=True)
    raise typer.Exit(code=1)


def seed_dev_command(
    user_count: Annotated[
        int,
        typer.Option(
            "--users",
            min=1,
            max=20,
            help="Number of regular development users to create.",
        ),
    ] = 3,
) -> None:
    """Populate the development database with random accounts and wishlists."""
    if not settings.is_development:
        _fail("seed-dev is available only when ENV=development.")

    try:
        with command_scope() as container:
            _seed_development_data(
                uow=container.get(UnitOfWork),
                user_repository=container.get(UserRepository),
                wishlist_repository=container.get(WishlistRepository),
                password_manager=container.get(PasswordManager),
                user_count=user_count,
            )
    except OperationalError:
        _fail("Database is unavailable. Start the stack and apply migrations first.")
    except SQLAlchemyError:
        _fail("Database error while seeding development data.")

    typer.secho("Development data is ready.", fg=typer.colors.GREEN)
    typer.echo(f"Logins: {', '.join(_account_usernames(user_count))}")
    typer.echo(f"Password for new accounts: {DEV_SEED_PASSWORD}")
