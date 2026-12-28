from sqlalchemy import Engine
from sqlalchemy.exc import OperationalError

READY_URL = "/health/ready"
LIVE_URL = "/health/live"


class TestLiveness:
    def test_returns_200_when_alive(self, client):
        response = client.get(LIVE_URL)

        assert response.status_code == 200
        assert response.json() == {"status": "alive"}


class TestReadiness:
    def test_returns_200_when_database_available(self, client):
        response = client.get(READY_URL)

        assert response.status_code == 200
        assert response.json() == {"status": "ready"}

    def test_returns_503_when_database_unavailable(self, client, monkeypatch):
        engine = client.app.state.dishka_container.get(Engine)

        def failing_connect(*args, **kwargs):
            raise OperationalError("SELECT 1", {}, Exception("database is down"))

        monkeypatch.setattr(engine, "connect", failing_connect)

        response = client.get(READY_URL)

        assert response.status_code == 503
        assert response.json() == {"status": "not ready"}
