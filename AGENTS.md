# AGENTS.md

## Project

Self-hosted, multi-user wishlist application. Single-user deployment mode is planned but not implemented yet.

## Stack

| Area | Stack |
| --- | --- |
| Frontend | React 19, TypeScript, React Router, Tailwind CSS|
| Backend | Python 3.12, FastAPI, SQLAlchemy, Dishka, uv |
| Data and cache | PostgreSQL 16, Redis |
| Runtime and proxy | Docker Compose, Traefik v3 |

## Repository map

| Path | Contents |
| --- | --- |
| `frontend/` | React application, OpenAPI-generated API types, Vitest tests |
| `backend/src/config.py` | Environment-based application settings |
| `backend/src/shared/` | Generic domain building blocks, mediator, Unit of Work, shared ports |
| `backend/src/modules/` | Business slices such as `users` and `wishlists` |
| `backend/src/infrastructure/` | FastAPI app, DI composition, database, Redis, and email adapters |
| `backend/alembic/` | Database migrations |
| `backend/tests/` | Unit and integration tests, fakes, and test DI providers |

## Architecture rules

The backend is a modular monolith with one vertical slice per business module. Keep module-specific behavior in its module and shared code generic.

- Domain aggregates are dataclasses with behavior; change state through methods.
- Commands go through the mediator to application handlers. Aggregates raise events; the Unit of Work collects them and the mediator dispatches them after commit.
- Use repositories for persisted aggregates. Read-side query functions in `queries/` receive a SQLAlchemy `Session` directly.
- Add ports only around dependencies whose implementations need to vary (for example, real storage versus an in-memory test fake). Call stable library code directly instead of wrapping it solely for tests.
- Keep ORM models in each module's `adapters/sqlalchemy/orm.py`; aggregate mapper registration in `infrastructure/database/sqlalchemy/orm.py`.
- Unit tests reach application handlers through the mediator and cover application/domain negative and boundary cases. Integration tests cover HTTP request validation (`422`) and endpoint wiring through a positive path.

See [docs/architecture.md](docs/architecture.md) for the runtime flow and design trade-offs.

## Commands

Use Docker Compose for the full application in development and production; see [README.md](README.md). Run package commands below when working directly on one package.

### Backend (run from `backend/`)

- Install dependencies: `uv sync`
- Tests: `uv run pytest`
- Format: `uv run ruff format`
- Lint: `uv run ruff check <path>`
- Typecheck changed files when needed: `uv run basedpyright <path>`

After changing an HTTP endpoint, regenerate the OpenAPI spec from the repository root with `bash scripts/generate-openapi-specs.sh`.

### Frontend (run from `frontend/`)

- Install dependencies: `npm ci`
- Tests: `npm test`
- Lint: `npm run lint`
- Typecheck: `npm run typecheck`
- Production build: `npm run build`

When running Vite directly, set `VITE_API_PROXY_TARGET=http://localhost:8000`.

## Commit conventions

Conventional Commits: `<type>(<scope>): <description>`.

Types: `feat`, `fix`, `refactor`, `style`, `chore`, `test`, `docs`, `build`, `ci`, `perf`.

Scopes: `backend`, `frontend`.

Subject only, no body. Add a body (max 3 lines) only when the diff cannot speak for itself; never narrate what changed.

Always propose a commit message at the end of every change the agent makes. The message must cover the entire diff, not just the last step.

<!-- BACKLOG.MD GUIDELINES START -->
<!-- backlog.md-instructions-version: 2.0.0 -->
## Backlog.md

This project uses Backlog.md for tasks (plans, acceptance criteria, Q&A), drafts, milestones, docs and project decisions.

- `backlog agent-instructions` — Start here for Backlog work.
- `backlog <command> --help` — Commands and options (record changes via CLI only).
<!-- BACKLOG.MD GUIDELINES END -->

Create Backlog.md tasks via `backlog task create`: Russian imperative title without a trailing period, one area label, matching `--type` and `--priority`, and dependencies only when genuinely blocked. Keep tasks short: write a brief description (context → change → expected result/check, mentioning only significant files, keys, numbers and alternatives) and omit acceptance criteria, final summary and modified files when they add nothing beyond the description.
