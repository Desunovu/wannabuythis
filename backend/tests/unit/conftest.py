from typing import cast

import pytest

from src.modules.users.ports.activation_token_storage import (
    ActivationTokenStorage,
)
from src.modules.users.ports.email_change_code_storage import EmailChangeCodeStorage
from src.modules.users.ports.refresh_token_store import RefreshTokenStore
from src.shared.application.mediator import Mediator
from src.shared.application.uow import UnitOfWork
from tests.di.container import create_unit_test_container
from tests.fakes import FakeActivationTokenStorage


@pytest.fixture
def unit_test_container():
    container = create_unit_test_container()
    yield container
    container.close()


@pytest.fixture
def unit_test_request_container(unit_test_container):
    with unit_test_container() as request_container:
        yield request_container


@pytest.fixture
def mediator(unit_test_request_container) -> Mediator:
    return unit_test_request_container.get(Mediator)


@pytest.fixture
def uow(unit_test_request_container) -> UnitOfWork:
    return unit_test_request_container.get(UnitOfWork)


@pytest.fixture
def refresh_token_store(unit_test_request_container) -> RefreshTokenStore:
    return unit_test_request_container.get(RefreshTokenStore)


@pytest.fixture
def activation_token_storage(unit_test_container) -> FakeActivationTokenStorage:
    return cast(
        FakeActivationTokenStorage,
        unit_test_container.get(ActivationTokenStorage),
    )


@pytest.fixture
def email_change_code_storage(unit_test_container) -> EmailChangeCodeStorage:
    return unit_test_container.get(EmailChangeCodeStorage)
