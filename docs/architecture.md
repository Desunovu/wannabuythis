# Architecture

## Runtime topology

```mermaid
flowchart LR
    Browser --> Traefik
    Traefik -->|web pages| Frontend[React and Vite]
    Traefik -->|/api/*| API[FastAPI]
    API --> PostgreSQL
    API --> Redis
    API --> SMTP[SMTP server]
```

The production frontend is served as static files. The development Compose overlay adds hot reload and Mailpit, which captures outgoing email for local testing.

## Backend request flow

Write requests are validated by FastAPI schemas, converted to commands, and sent through the mediator to application handlers. Handlers receive their module repositories as explicit dependencies and load or change aggregates through them. Each repository registers itself with the request-scoped Unit of Work on creation; the Unit of Work commits or rolls back the SQLAlchemy transaction, then exposes newly raised domain events to the mediator. Event handling is currently in-process; durable outbox processing is planned.

Read requests use storage-aware query functions that receive a SQLAlchemy `Session` directly. They do not go through aggregate repositories.

## Module boundaries

The backend is a modular monolith: `users` and `wishlists` each own a business aggregate and its domain, application handlers, ports, queries, HTTP entrypoints, and adapters, but run in one API process and share one database. `shared` contains generic building blocks used by both modules; `infrastructure` is the composition root that binds module ports to framework and storage adapters and wires request-scoped repositories, the Unit of Work, and the mediator.

ORM models live beside their owning modules and are mapped to plain dataclass aggregates explicitly. This keeps domain objects independent of SQLAlchemy, at the cost of manual mapping code and duplicated field declarations.

Ports are reserved for dependencies that need different implementations across environments, such as Redis-backed activation-token storage and its in-memory test fake. Stable library code is called directly instead of being wrapped only to make tests mock it.

## Frontend and API contract

The backend generates an OpenAPI document. The checked-in frontend OpenAPI schema and TypeScript API types are derived from it; a GitHub Actions workflow checks that the generated spec stays current after backend changes.

## Tests

Backend unit tests exercise application handlers through the mediator and cover domain and application failure paths. Integration tests exercise HTTP wiring and request validation. Frontend component and API behavior is tested with Vitest and Testing Library.
