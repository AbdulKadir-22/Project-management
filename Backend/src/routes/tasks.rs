use axum::{
    extract::{Path, Query, State},
    http::StatusCode,
    Json,
};
use uuid::Uuid;

use crate::{
    error::AppError,
    extractors::{auth::AuthAdmin, tenant::ProjectContext},
    models::task::{
        BoardQuery, CreateTaskRequest, MoveTaskRequest, Task, TaskPriority, TaskStatus,
        UpdateTaskRequest,
    },
    state::{AppState, CachedEntry},
};

#[utoipa::path(
    get,
    path = "/api/board",
    tag = "Board",
    params(
        ("X-Project-Slug" = String, Header, description = "Project slug"),
        ("tag" = Option<String>, Query, description = "Optional tag filter")
    ),
    responses(
        (status = 200, description = "Tasks ordered by status and position", body = Vec<Task>)
    )
)]
pub async fn get_board(
    State(state): State<AppState>,
    ctx: ProjectContext,
    Query(query): Query<BoardQuery>,
) -> Result<Json<Vec<Task>>, AppError> {
    let tasks: Vec<Task> = if let Some(tag) = query.tag.filter(|t| !t.trim().is_empty()) {
        sqlx::query_as(
            "SELECT id, project_id, task_key, title, description, status, tag, priority,
                    progress_pct, position, pr_label, created_at, updated_at
             FROM tasks
             WHERE project_id = $1 AND tag = $2
             ORDER BY status ASC, position ASC",
        )
        .bind(ctx.project_id)
        .bind(tag)
        .fetch_all(&state.db)
        .await?
    } else {
        if let Some(entry) = state.board_cache.get(&ctx.project_id) {
            if entry.is_fresh() {
                return Ok(Json(entry.value.clone()));
            }
        }

        let all_tasks: Vec<Task> = sqlx::query_as(
            "SELECT id, project_id, task_key, title, description, status, tag, priority,
                    progress_pct, position, pr_label, created_at, updated_at
             FROM tasks
             WHERE project_id = $1
             ORDER BY status ASC, position ASC",
        )
        .bind(ctx.project_id)
        .fetch_all(&state.db)
        .await?;

        state
            .board_cache
            .insert(ctx.project_id, CachedEntry::new(all_tasks.clone()));

        all_tasks
    };

    Ok(Json(tasks))
}

#[utoipa::path(
    post,
    path = "/api/tasks",
    tag = "Admin - Tasks",
    params(("X-Project-Slug" = String, Header, description = "Project slug")),
    request_body = CreateTaskRequest,
    responses(
        (status = 201, description = "Task created", body = Task),
        (status = 401, description = "Unauthorized")
    )
)]
pub async fn create_task(
    State(state): State<AppState>,
    _admin: AuthAdmin,
    ctx: ProjectContext,
    Json(payload): Json<CreateTaskRequest>,
) -> Result<(StatusCode, Json<Task>), AppError> {
    let status = payload.status.unwrap_or(TaskStatus::Todo);
    let priority = payload.priority.unwrap_or(TaskPriority::Medium);
    let progress_pct = payload.progress_pct.unwrap_or(0);

    let position = match payload.position {
        Some(pos) => pos,
        None => {
            let max_pos: (Option<f64>,) = sqlx::query_as(
                "SELECT MAX(position) FROM tasks WHERE project_id = $1 AND status = $2",
            )
            .bind(ctx.project_id)
            .bind(&status)
            .fetch_one(&state.db)
            .await?;

            max_pos.0.unwrap_or(0.0) + 1000.0
        }
    };

    let task: Task = sqlx::query_as(
        "INSERT INTO tasks (
            project_id, task_key, title, description, status, tag, priority,
            progress_pct, position, pr_label
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         RETURNING id, project_id, task_key, title, description, status, tag, priority,
                   progress_pct, position, pr_label, created_at, updated_at",
    )
    .bind(ctx.project_id)
    .bind(payload.task_key)
    .bind(payload.title)
    .bind(payload.description)
    .bind(status)
    .bind(payload.tag)
    .bind(priority)
    .bind(progress_pct)
    .bind(position)
    .bind(payload.pr_label)
    .fetch_one(&state.db)
    .await?;

    state.invalidate_tenant_cache(ctx.project_id);

    Ok((StatusCode::CREATED, Json(task)))
}

#[utoipa::path(
    patch,
    path = "/api/tasks/{id}",
    tag = "Admin - Tasks",
    params(
        ("X-Project-Slug" = String, Header, description = "Project slug"),
        ("id" = Uuid, Path, description = "Task ID")
    ),
    request_body = UpdateTaskRequest,
    responses(
        (status = 200, description = "Task updated", body = Task),
        (status = 401, description = "Unauthorized"),
        (status = 404, description = "Task not found")
    )
)]
pub async fn update_task(
    State(state): State<AppState>,
    _admin: AuthAdmin,
    ctx: ProjectContext,
    Path(task_id): Path<Uuid>,
    Json(payload): Json<UpdateTaskRequest>,
) -> Result<Json<Task>, AppError> {
    let task: Task = sqlx::query_as(
        "UPDATE tasks
         SET task_key = COALESCE($1, task_key),
             title = COALESCE($2, title),
             description = COALESCE($3, description),
             status = COALESCE($4, status),
             tag = COALESCE($5, tag),
             priority = COALESCE($6, priority),
             progress_pct = COALESCE($7, progress_pct),
             pr_label = COALESCE($8, pr_label),
             updated_at = NOW()
         WHERE id = $9 AND project_id = $10
         RETURNING id, project_id, task_key, title, description, status, tag, priority,
                   progress_pct, position, pr_label, created_at, updated_at",
    )
    .bind(payload.task_key)
    .bind(payload.title)
    .bind(payload.description)
    .bind(payload.status)
    .bind(payload.tag)
    .bind(payload.priority)
    .bind(payload.progress_pct)
    .bind(payload.pr_label)
    .bind(task_id)
    .bind(ctx.project_id)
    .fetch_optional(&state.db)
    .await?
    .ok_or_else(|| AppError::NotFound("Task not found".to_string()))?;

    state.invalidate_tenant_cache(ctx.project_id);

    Ok(Json(task))
}

#[utoipa::path(
    patch,
    path = "/api/tasks/{id}/move",
    tag = "Admin - Tasks",
    params(
        ("X-Project-Slug" = String, Header, description = "Project slug"),
        ("id" = Uuid, Path, description = "Task ID")
    ),
    request_body = MoveTaskRequest,
    responses(
        (status = 200, description = "Task moved", body = Task),
        (status = 401, description = "Unauthorized"),
        (status = 404, description = "Task not found")
    )
)]
pub async fn move_task(
    State(state): State<AppState>,
    _admin: AuthAdmin,
    ctx: ProjectContext,
    Path(task_id): Path<Uuid>,
    Json(payload): Json<MoveTaskRequest>,
) -> Result<Json<Task>, AppError> {
    let task: Task = sqlx::query_as(
        "UPDATE tasks
         SET status = $1,
             position = $2,
             updated_at = NOW()
         WHERE id = $3 AND project_id = $4
         RETURNING id, project_id, task_key, title, description, status, tag, priority,
                   progress_pct, position, pr_label, created_at, updated_at",
    )
    .bind(payload.status)
    .bind(payload.position)
    .bind(task_id)
    .bind(ctx.project_id)
    .fetch_optional(&state.db)
    .await?
    .ok_or_else(|| AppError::NotFound("Task not found".to_string()))?;

    state.invalidate_tenant_cache(ctx.project_id);

    Ok(Json(task))
}

#[utoipa::path(
    delete,
    path = "/api/tasks/{id}",
    tag = "Admin - Tasks",
    params(
        ("X-Project-Slug" = String, Header, description = "Project slug"),
        ("id" = Uuid, Path, description = "Task ID")
    ),
    responses(
        (status = 204, description = "Task deleted"),
        (status = 401, description = "Unauthorized"),
        (status = 404, description = "Task not found")
    )
)]
pub async fn delete_task(
    State(state): State<AppState>,
    _admin: AuthAdmin,
    ctx: ProjectContext,
    Path(task_id): Path<Uuid>,
) -> Result<StatusCode, AppError> {
    let result = sqlx::query("DELETE FROM tasks WHERE id = $1 AND project_id = $2")
        .bind(task_id)
        .bind(ctx.project_id)
        .execute(&state.db)
        .await?;

    if result.rows_affected() == 0 {
        return Err(AppError::NotFound("Task not found".to_string()));
    }

    state.invalidate_tenant_cache(ctx.project_id);

    Ok(StatusCode::NO_CONTENT)
}
