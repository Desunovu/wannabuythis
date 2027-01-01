from src.modules.users.domain.events import UserCreated
from src.modules.wishlists.domain.events import WishlistCreated
from tests.fakes import FakeUnitOfWork, FakeUserRepository, FakeWishlistRepository


class TestUnitOfWork:
    def test_repository_registers_itself_with_uow(self):
        uow = FakeUnitOfWork()
        user_repository = FakeUserRepository(uow)

        assert tuple(uow.aggregate_repositories) == (user_repository,)

    def test_collects_and_drains_events_from_registered_repositories(
        self, user, wishlist
    ):
        uow = FakeUnitOfWork()
        FakeUserRepository(uow).add(user)
        FakeWishlistRepository(uow).add(wishlist)

        events = list(uow.collect_new_events())

        assert events == [
            UserCreated(username=user.username, email=user.email),
            WishlistCreated(uuid=wishlist.uuid, name=wishlist.name),
        ]
        assert list(uow.collect_new_events()) == []
