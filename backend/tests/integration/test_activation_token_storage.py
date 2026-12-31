from datetime import timedelta

from fakeredis import FakeRedis

from src.modules.users.adapters.redis.activation_token_storage import (
    RedisActivationTokenStorage,
)


def _make_storage(
    ttl: timedelta = timedelta(hours=1),
    resend_cooldown: timedelta = timedelta(minutes=3),
) -> RedisActivationTokenStorage:
    return RedisActivationTokenStorage(
        redis_client=FakeRedis(),
        activation_token_lifetime=ttl,
        resend_cooldown=resend_cooldown,
    )


def test_save_get_delete_cycle():
    storage = _make_storage()
    storage.save_activation_token("alice", "token-1")
    assert storage.get_activation_token("alice") == "token-1"
    storage.delete_activation_token("alice")
    assert storage.get_activation_token("alice") is None


def test_token_is_stored_with_ttl():
    storage = _make_storage(ttl=timedelta(hours=1))
    storage.save_activation_token("alice", "token-1")
    assert 0 < storage.redis_client.ttl("activation:alice") <= 3600


def test_resend_overwrites_previous_token():
    storage = _make_storage()
    storage.save_activation_token("alice", "token-1")
    storage.save_activation_token("alice", "token-2")
    assert storage.get_activation_token("alice") == "token-2"


def test_resend_cooldown_is_acquired_once_with_ttl():
    storage = _make_storage(resend_cooldown=timedelta(minutes=3))

    assert storage.try_acquire_resend_cooldown("alice") is True
    assert storage.try_acquire_resend_cooldown("alice") is False
    assert storage.try_acquire_resend_cooldown("bob") is True
    assert 0 < storage.redis_client.ttl("activation:resend-cooldown:alice") <= 180


def test_resend_cooldown_can_be_acquired_after_expiry():
    storage = _make_storage(resend_cooldown=timedelta(minutes=3))
    assert storage.try_acquire_resend_cooldown("alice") is True

    storage.redis_client.delete("activation:resend-cooldown:alice")

    assert storage.try_acquire_resend_cooldown("alice") is True
