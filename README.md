# Wannabuythis

A web application for creating, managing, and sharing wishlists with others.

## Features

- **User Auth**: Secure local sign-in and registration
- **Wishlist Tools**: Create, edit, and archive lists
- **Item Control**: Track status, priority, and quantity

## Architecture

The backend follows the patterns from *Architecture Patterns with Python* (Percival, Gregory); the pattern inventory, layout, and conventions are in [AGENTS.md](./AGENTS.md).

Two patterns did not pay off:
- **Pure domain model with imperative mapping** — the promised storage swap is illusory, and hand-written mappers cost more than declarative models.
- **Ports and adapters for every dependency** — only dependencies actually swapped in DI containers need a port; the rest are used directly.

## Development

### Requirements

- Git
- **Docker** (`docker`)
- **Docker Compose** (`docker-compose`)
- **Docker BuildKit** (`docker-buildx`)

### Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/desunovu/wannabuythis.git
   cd wannabuythis
   ```

2. **Start the application**

   For development with hot-reload:
   ```bash
   docker compose -f compose.yml -f compose.dev.yml watch
   ```

3. **Access the application**
   - Application: http://localhost — Traefik routes `/api/*` to the backend and `/*` to the frontend
   - Backend API docs: http://localhost:8000/docs
   - Traefik dashboard: http://localhost:8080

   The backend, frontend, and PostgreSQL are also reachable directly on ports 8000, 3000, and 5432.

## Deployment

### Docker Compose

1. **Configure the environment**
   ```bash
   cp .env.example .env
   ```
   Fill in the secrets, database, and mail settings.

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

3. **Access the application**
   - Local: http://localhost
   - Public: https://<your_domain>

## Planned Features

- **Marketplace Integration**: Add direct links to products
- **Private Wishlists**: Create private wishlists visible only to you
- **Gift Reservation**: Reserve gifts to prevent duplicate purchases
- **Reliable Event Processing**: Persist domain events (outbox) and process them asynchronously instead of in-process

## CI/CD

GitHub Actions runs backend tests, ruff lint, and an OpenAPI spec check on pull requests touching `backend/**`; Docker images are built and pushed to GitHub Container Registry on manual trigger, and releases are created from the `VERSION` file.

## License

This project is licensed under the [GNU Affero General Public License v3.0](./LICENSE) (AGPL-3.0).
