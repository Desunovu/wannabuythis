from datetime import timedelta

from fakeredis import FakeRedis

from src.infrastructure.cache.redis.activation_token_storage import (
    RedisActivationTokenStorage,
)


def _make_storage(ttl: timedelta = timedelta(hours=1)) -> RedisActivationTokenStorage:
    return RedisActivationTokenStorage(
        redis_client=FakeRedis(), activation_token_lifetime=ttl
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
