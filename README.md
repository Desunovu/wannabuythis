# WannaBuyThis

A self-hosted wishlist app for organizing items by occasion. Users create private or public lists, add items, set priorities and quantities, and track what has been purchased. Multi-user accounts are available today (single-user mode coming soon).

## Features

- **Accounts and permissions:** register with email and password, confirm the email address, sign in and out, and change account details. Owners manage their own wishlists; admins can manage user accounts.
- **Wishlists:** create and archive multiple lists, make them public for sharing, and track each item's quantity, unit, priority, and purchase status.
- **Self-hosting:** Docker Compose runs the frontend, backend, PostgreSQL, Redis, and Traefik. The development setup includes Mailpit to capture test emails.

## Architecture

The frontend is React, TypeScript, and Vite. The backend is FastAPI with SQLAlchemy; PostgreSQL stores application data, while Redis supports activation tokens, activation resend cooldowns, verification codes, and rate limiting. Traefik routes browser traffic and `/api/*` requests. Backend modules use a modular-monolith structure, and the frontend API types are generated from OpenAPI. See [the architecture notes](docs/architecture.md) for the request flow and trade-offs.

## Run locally

Requirements: Docker Compose v2 with the Compose Watch feature and Docker Buildx. Copy `.env.example` to `.env` and replace `SECRET_KEY` with a random value of at least 32 characters.

```bash
cp .env.example .env
docker compose -f compose.yml -f compose.dev.yml watch
```

Open <http://localhost> for the app. In development, all outgoing mail goes to Mailpit (SMTP `mailpit:1025`, web inbox at <http://localhost:8025>) with sender `noreply@example.com` and no TLS or authentication. To create development accounts and populated wishlists:

```bash
docker compose -f compose.yml -f compose.dev.yml exec backend python -m src.cli seed-dev --users 3
```

The command creates a `devadmin` account and the requested `devuserNN` accounts, then prints their logins and password. It runs only with `ENV=development`.

## Production deployment

Copy `.env.example` to `.env`, replace its template values, set a random `SECRET_KEY` of at least 32 characters, a strong `POSTGRES_PASSWORD`, and `BASE_URL` to the public URL of the frontend (for example `https://wishlist.example.com`), and configure `SMTP_*` so the app can send account activation emails. Start the HTTP deployment:

```bash
docker compose up -d
```

The backend applies database migrations at startup. Create the first active administrator once the stack is running:

```bash
docker compose exec backend python -m src.cli bootstrap-admin --username admin --email you@example.com
```

The command prompts for the administrator password.

For public HTTPS, set `DOMAIN` and `ACME_EMAIL`, ensure the domain points to the host and ports 80 and 443 are reachable, then run:

```bash
docker compose -f compose.yml -f compose.tls.yml up -d
```

Traefik obtains and renews Let's Encrypt certificates and redirects HTTP to HTTPS.

## CI

For pull requests that touch `backend/**`, GitHub Actions runs backend tests and checks that `frontend/openapi.json` matches the API. Ruff lint is advisory and does not block the workflow; frontend checks are not part of CI yet. A manual workflow publishes Docker images to GitHub Container Registry. Pushing a `VERSION` change to `main` creates a draft prerelease.

## Roadmap

Planned and in-progress work is tracked in [Backlog.md](backlog/tasks/).

## License

This project is licensed under the [GNU Affero General Public License v3.0](LICENSE) (AGPL-3.0).
