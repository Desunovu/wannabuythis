# Wannabuythis

A wishlist app that runs either as a multi-user instance with its own registration and sign-in, or as a single-user instance for one person. Keep a list per occasion and track each item by status, priority, and quantity.

## Architecture

The backend follows the patterns from *Architecture Patterns with Python* (Percival, Gregory); the pattern inventory, layout, and conventions are in [AGENTS.md](./AGENTS.md).

Not all of those patterns paid off. For example, the pure domain model with imperative SQLAlchemy mapping keeps costing more than declarative models.

## Development

### Requirements

`docker-compose` and `docker-buildx`.

### Setup

Start the application with hot-reload (React/Vite frontend):

```bash
docker compose -f compose.yml -f compose.dev.yml watch
```

Open http://localhost — Traefik routes `/api/*` to the backend and everything else to the frontend. The API docs are at http://localhost:8000/docs, the Traefik dashboard at http://localhost:8080, and the frontend and PostgreSQL are also exposed directly on 3000 and 5432. The frontend source is in `frontend/`; install its dependencies with `cd frontend && npm ci`, run the Docker Compose development environment with hot reload, and create a production bundle with `npm run build`. When running Vite directly outside Compose, set `VITE_API_PROXY_TARGET=http://localhost:8000`. The production Docker image serves the static Vite bundle on port 3000 and falls back to `index.html` for client routes.

To populate the development database with random wishlists, run:

```bash
docker compose -f compose.yml -f compose.dev.yml exec backend python -m src.cli seed-dev --users 3
```

The command is available only when `ENV=development`. It creates a `devadmin` superuser and the requested number of `devuserNN` accounts.

## Deployment

### Docker Compose

1. **Configure the environment**

   Fill in the values for your environment. Keep the file readable only by the deploy user.
   ```bash
   cp .env.example .env
   chmod 600 .env
   ```

2. **Start the application**

   For a local HTTP deployment:
   ```bash
   docker compose up -d
   ```

   For a public HTTPS deployment (`DOMAIN` must resolve to the host, ports 80 and 443 must be reachable):
   ```bash
   docker compose -f compose.yml -f compose.tls.yml up -d
   ```
   Traefik obtains and renews Let's Encrypt certificates and redirects HTTP to HTTPS.

3. **Create the first administrator** (once, after the stack has started)
   ```bash
   docker compose exec backend python -m src.cli bootstrap-admin --username owner --email owner@example.com
   ```
   The command prompts for the password twice and creates an active superuser.

   For automation, pipe the password through stdin:
   ```bash
   docker compose exec -T backend python -m src.cli bootstrap-admin --username owner --email owner@example.com --password-stdin
   ```

## Planned Features

- **Marketplace Integration**: Add direct links to products
- **Private Wishlists**: Create private wishlists visible only to you
- **Gift Reservation**: Reserve gifts to prevent duplicate purchases
- **Single-User Mode**: Run an instance for one person with registration disabled
- **Reliable Event Processing**: Persist domain events (outbox) and process them asynchronously instead of in-process

## CI/CD

GitHub Actions runs backend tests, ruff lint, and an OpenAPI spec check on pull requests touching `backend/**`; Docker images are built and pushed to GitHub Container Registry on manual trigger, and releases are created from the `VERSION` file.

## License

This project is licensed under the [GNU Affero General Public License v3.0](./LICENSE) (AGPL-3.0).
