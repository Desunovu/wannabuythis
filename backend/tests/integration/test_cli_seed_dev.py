from contextlib import nullcontext

from typer.testing import CliRunner

from src.cli.commands.seed_dev import DEV_ADMIN_USERNAME, DEV_SEED_PASSWORD
from src.cli.main import app
from src.config import settings
from src.modules.users.application.password_manager import PasswordManager

runner = CliRunner()


def test_seed_dev_command_creates_accounts_and_skips_existing(
    monkeypatch, integration_test_container, sqlalchemy_uow
):
    # Run the real command against the test database, as in development.
    monkeypatch.setattr(settings, "env", "development")
    monkeypatch.setattr(
        "src.cli.commands.seed_dev.command_scope",
        lambda: nullcontext(integration_test_container),
    )

    result = runner.invoke(app, ["seed-dev", "--users", "1"])

    assert result.exit_code == 0
    assert f"Logins: {DEV_ADMIN_USERNAME}, devuser01" in result.output
    assert f"Password for new accounts: {DEV_SEED_PASSWORD}" in result.output

    password_manager = PasswordManager()
    for username, is_superuser in ((DEV_ADMIN_USERNAME, True), ("devuser01", False)):
        user = sqlalchemy_uow.user_repository.get_readonly(username)
        assert user.is_active is True
        assert user.is_superuser is is_superuser
        assert password_manager.verify_password(DEV_SEED_PASSWORD, user.password_hash)

    wishlists = sqlalchemy_uow.wishlist_repository.list_owned_by(DEV_ADMIN_USERNAME)
    assert any(
        wishlist.is_public and not wishlist.is_archived and len(wishlist.items) >= 3
        for wishlist in wishlists
    )

    wishlists_after_first_run = len(sqlalchemy_uow.wishlist_repository.list_all())
    repeated = runner.invoke(app, ["seed-dev", "--users", "1"])

    assert repeated.exit_code == 0
    assert (
        len(sqlalchemy_uow.wishlist_repository.list_all()) == wishlists_after_first_run
    )


def test_seed_dev_command_rejects_non_development_environment():
    # Tests run with ENV=testing, so the command must refuse to seed.
    result = runner.invoke(app, ["seed-dev"])

    assert result.exit_code == 1
    assert "seed-dev is available only when ENV=development." in result.output
