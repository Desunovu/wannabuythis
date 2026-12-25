# AGENTS.md

## Project

Monorepo with a wishlist application, consisting of a backend and a frontend.

## Stack

**Application**

- **Frontend**: Nuxt.js (Vue-based framework)
- **Backend**: FastAPI with SQLAlchemy
- **Database**: PostgreSQL 16
- **Cache**: Redis
- **Proxy**: Traefik v3
- **Deployment**: Docker

**Backend**

- **Workdir**: `backend/`
- **Language**: Python 3.12
- **DI container**: dishka
- **Auth**: pyjwt, passlib (argon2)
- **Package manager**: uv

## Backend folder structure

| Path | Contents |
| --- | --- |
| `/src/config.py` | Application settings loaded from environment variables |
| `/src/shared` | Shared kernel: DDD building blocks, mediator + UnitOfWork, abstract ports, utils, logger, and shared technical primitives such as the SQLAlchemy registry and column types |
| `/src/modules` | Isolated business modules (`users`, `wishlists`, ...), one per aggregate, each a vertical slice: `domain`, `application`, `ports`, `queries`, `entrypoints`, `adapters` |
| `/src/infrastructure` | Composition root and app assembly: SQLAlchemy mapper aggregation, Redis, dishka container, FastAPI app |
| `/alembic` | Migrations for the schema declared in module adapters (`modules/*/adapters/sqlalchemy/orm.py`) and aggregated by `infrastructure/database/sqlalchemy/orm.py` |
| `/tests` | pytest by levels: `unit`, `integration`, shared `fakes`, plus test DI wiring in `di` |

## Architecture principles

Modular monolith of per-aggregate vertical slices: commands and events flow through a mediator to handlers that mutate a rich domain model.

| Principle | In practice |
| --- | --- |
| Rich domain model | Plain dataclasses with behaviour; state changes go through methods, not public setters |
| Aggregates & value objects | One aggregate per module; shared building blocks in `src/shared/domain` |
| Domain events | Raised by aggregates, collected by the UoW, and dispatched after the commit |
| Commands & handlers | One handler per command in `application/command_handlers.py` |
| Mediator | Commands and domain events flow through registered handlers, with a queue that chains newly raised events |
| Unit of Work | Commits or rolls back a transaction and collects new domain events |
| Repository | Only for aggregates that are actually persisted |
| CQRS read side | Storage-aware query functions in `queries/` take a SQLAlchemy `Session` directly instead of going through repositories |
| Ports & adapters | Only for dependencies swapped between DI environments; each has an abstract port, a concrete adapter, and an in-memory fake for tests |
| Dependency injection | Environment-aware dishka containers for production, development, and tests |
| Imperative mapping | ORM models in `adapters/sqlalchemy/orm.py` are mapped to domain objects by hand |
| Unit tests | Reach handlers only through the mediator, covering all negative and boundary cases of the application layer and the domain beneath it |
| Integration tests | Cover each endpoint once through its longest positive path and the request-schema validation at the HTTP boundary (`422`), which never reaches the mediator; application and domain negative/boundary cases belong to unit tests |

The trade-offs behind the patterns above are described in [README.md](./README.md).

## Backend commands

- Install dependencies:
  ```bash
  uv sync
  ```

- Run tests:
  ```bash
  uv run pytest
  ```

- Format code:
  ```bash
  uv run ruff format
  ```

- Lint and typecheck (basedpyright is a stricter pyright; run only on changed
  files when needed, not routinely):
  ```bash
  uv run ruff check <path>
  uv run basedpyright <path>
  ```

- After changing any HTTP endpoint, regenerate the OpenAPI spec
  ```bash
  ./scripts/generate-openapi-specs.sh
  ```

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
