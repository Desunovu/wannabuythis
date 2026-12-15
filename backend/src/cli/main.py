import logging

import typer

from src.cli.commands.bootstrap_admin import bootstrap_admin_command
from src.cli.commands.seed_dev import seed_dev_command

app = typer.Typer(
    no_args_is_help=True,
    add_completion=False,
    help="Administrative commands for WannaBuyThis.",
)


@app.callback()
def callback() -> None:
    """Run an administrative command."""


app.command("bootstrap-admin")(bootstrap_admin_command)
app.command("seed-dev")(seed_dev_command)


def main() -> None:
    logging.basicConfig(
        level=logging.INFO,
        format="%(levelname)s %(name)s: %(message)s",
    )
    app()
