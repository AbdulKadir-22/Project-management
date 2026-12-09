# hub-backend

A multi-tenant Rust + Axum + PostgreSQL backend powering multiple "build-in-public" project hubs across subdomains (`neargrab.abdulkadir.in`, `skaur.abdulkadir.in`, `beyond-sleep.abdulkadir.in`).

## Features

- **Multi-Tenant Isolation**: Resolves the active project per request via `ProjectContext` (`X-Project-Slug` header first, falling back to `Host` subdomain).
- **In-Memory Tenant Cache**: `DashMap<String, Uuid>` preloaded on startup with automatic PostgreSQL fallback on cache miss.
- **Single-Admin Authentication**: Argon2id password hashing + HS256 JWT stored in an `HttpOnly; SameSite=Lax` cookie (`hub_auth`).
- **Automatic Migrations & Seeding**: Runs `sqlx::migrate!("./migrations")` on startup and seeds initial projects (`neargrab`, `skaur`, `beyond-sleep`), KPI metrics, and an optional initial admin account.
- **Kanban Board & Devlogs**: Full CRUD for project tasks (with fractional positioning for drag-and-drop) and markdown devlog/milestone/postmortem posts.

## Quick Start

### 1. Configure Environment
Copy `.env.example` to `.env` and set your PostgreSQL connection string and secrets:

```bash
cp .env.example .env
```

Required variables:
- `DATABASE_URL`: PostgreSQL connection string
- `PORT`: HTTP port (default `8080`)
- `JWT_SECRET`: Long random secret for signing JWTs
- `COOKIE_DOMAIN`: Leave empty for `localhost`; set to `.abdulkadir.in` in production
- `COOKIE_SECURE`: `false` for local HTTP, `true` for production HTTPS
- `ADMIN_EMAIL` / `ADMIN_PASSWORD`: Used to seed the initial admin if `admins` is empty

### 2. Run Locally

```bash
cargo run
```

The server will:
1. Connect to PostgreSQL
2. Run all SQL migrations in `migrations/`
3. Seed the initial admin (if `admins` is empty and `ADMIN_EMAIL`/`ADMIN_PASSWORD` are set)
4. Preload the tenant cache
5. Listen on `0.0.0.0:$PORT`

### 3. Run Tests

```bash
cargo test
```

Unit and router tests run without requiring a live database connection.

## Documentation

- [System Architecture & API Reference](docs/ARCHITECTURE.md)
