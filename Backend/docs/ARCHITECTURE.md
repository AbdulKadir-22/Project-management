# System Architecture & API Reference

## Architecture Overview

```text
Client (neargrab.abdulkadir.in / localhost:3000)
   │
   ▼
Axum Router (CORS + TraceLayer + CompressionLayer)
   ├── Global Routes (/api/health, /api/auth/*)
   └── Tenant-Scoped Routes
          │
          ▼
   ProjectContext Extractor
     1. Check `X-Project-Slug` header
     2. Fallback to `Host` subdomain (`<slug>.abdulkadir.in` or `<slug>.localhost`)
     3. Lookup `slug -> project_id` in `AppState.tenant_cache` (DashMap)
     4. Fallback to PostgreSQL `projects` table on cache miss
          │
          ▼
   AuthAdmin Extractor (for protected admin routes)
     1. Read `hub_auth` HttpOnly cookie
     2. Verify HS256 JWT with `JWT_SECRET`
```

## Database Schema

Defined in `migrations/202612080001_init.sql`:

- **`admins`**: Single-admin credentials (`id`, `email`, `password_hash`, `created_at`).
- **`projects`**: Tenant records (`id`, `slug`, `name`, `tagline`, `github_url`, `sponsor_url`, `theme_config`).
- **`project_metrics`**: Ordered KPI cards per project (`label`, `value`, `icon_key`, `display_order`).
- **`tasks`**: Kanban board items scoped to `project_id` with `task_status` (`todo`, `in_progress`, `in_review`, `done`), `task_priority` (`low`, `medium`, `high`), `progress_pct`, and `position` (`DOUBLE PRECISION` for fractional drag-and-drop).
- **`posts`**: Markdown devlogs/milestones/postmortems scoped to `project_id`, optionally linked to a `task` via `linked_task_id`.

## API Endpoints

### Health & Auth (Global)
| Method | Path | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Returns `{"status": "ok"}` |
| `POST` | `/api/auth/login` | Public | Verifies email/password, sets `hub_auth` cookie |
| `POST` | `/api/auth/logout` | Public | Clears `hub_auth` cookie |
| `GET` | `/api/auth/me` | `AuthAdmin` | Returns `{ "email": "..." }` or `401` |

### Public (Tenant-Scoped via `ProjectContext`)
| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/api/project` | Project metadata + ordered `project_metrics` |
| `GET` | `/api/board?tag=` | All tasks for project ordered by `status, position` |
| `GET` | `/api/posts?type=` | Published posts ordered by `published_at DESC` |
| `GET` | `/api/posts/:slug` | Single published post + optional `linked_task` summary |

### Admin (Protected by `AuthAdmin` + `ProjectContext`)
| Method | Path | Description |
| :--- | :--- | :--- |
| `POST` | `/api/tasks` | Create a task (auto-appends `position` if omitted) |
| `PATCH` | `/api/tasks/:id` | Update task fields |
| `PATCH` | `/api/tasks/:id/move` | Update `status` and fractional `position` |
| `DELETE` | `/api/tasks/:id` | Delete a task |
| `GET` | `/api/admin/posts` | List all posts including drafts |
| `POST` | `/api/posts` | Create a post or draft |
| `PATCH` | `/api/posts/:slug` | Update post/draft or toggle `published` (pass post UUID) |
| `DELETE` | `/api/posts/:slug` | Delete a post (pass post UUID) |
| `PATCH` | `/api/metrics/:id` | Update a KPI metric card |
