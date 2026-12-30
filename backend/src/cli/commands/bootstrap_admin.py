from typing import Annotated, NoReturn

import typer
from sqlalchemy.exc import IntegrityError, OperationalError, SQLAlchemyError

from src.cli.runtime import command_scope
from src.cli.security import PasswordInputError, read_password
from src.modules.users.application.commands import BootstrapAdmin
from src.modules.users.domain.exceptions import UserEmailExists, UserExists
from src.shared.application.mediator import Mediator
from src.shared.exceptions import ApplicationException


def _fail(message: str) -> NoReturn:
    typer.secho(f"Error: {message}", fg=typer.colors.RED, err=True)
    raise typer.Exit(code=1)


def bootstrap_admin_command(
    username: Annotated[
        str,
        typer.Option(
            "--username",
            prompt="Username",
            help="Username of the administrator.",
        ),
    ],
    email: Annotated[
        str,
        typer.Option(
            "--email",
            prompt="Email",
            help="Email of the administrator.",
        ),
    ],
    password_stdin: Annotated[
        bool,
        typer.Option(
            "--password-stdin",
            help="Read the password from the first line of stdin.",
        ),
    ] = False,
) -> None:
    """Create the first active superuser."""
    try:
        password = read_password(password_stdin)
    except PasswordInputError as exc:
        _fail(str(exc))

    try:
        with command_scope() as container:
            container.get(Mediator).handle(
                BootstrapAdmin(
                    username=username,
                    email=email,
                    password=password,
                )
            )
    except UserExists:
        typer.secho(
            f"User '{username}' already exists; nothing changed.",
            fg=typer.colors.YELLOW,
        )
        raise typer.Exit(code=0)
    except UserEmailExists as exc:
        _fail(str(exc))
    except ApplicationException as exc:
        _fail(str(exc))
    except OperationalError:
        _fail("Database is unavailable. Start the stack and apply migrations first.")
    except IntegrityError:
        _fail("Could not create the administrator because of a data conflict.")
    except SQLAlchemyError:
        _fail("Database error while creating the administrator.")
    else:
        typer.secho(
            f"Administrator '{username}' created.",
            fg=typer.colors.GREEN,
        )
