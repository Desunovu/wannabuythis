import sys

import typer


class PasswordInputError(Exception):
    pass


def read_password(password_stdin: bool) -> str:
    """Read a password without accepting it through command-line arguments."""
    if password_stdin:
        password = sys.stdin.readline().rstrip("\r\n")
    else:
        password = typer.prompt(
            "Password",
            hide_input=True,
            confirmation_prompt=True,
        )

    if not password:
        raise PasswordInputError("Password must not be empty.")

    return password
