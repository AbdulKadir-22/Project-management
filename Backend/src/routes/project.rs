use axum::{
    extract::{Path, State},
    Json,
};
use uuid::Uuid;

use crate::{
    error::AppError,
    extractors::{auth::AuthAdmin, tenant::ProjectContext},
    models::project::{Project, ProjectMetric, ProjectWithMetrics, UpdateMetricRequest},
    state::{AppState, CachedEntry},
};

#[utoipa::path(
    get,
    path = "/api/project",
    tag = "Project",
    params(("X-Project-Slug" = String, Header, description = "Project slug")),
    responses(
        (status = 200, description = "Project metadata and metrics", body = ProjectWithMetrics),
        (status = 404, description = "Project not found")
    )
)]
pub async fn get_project(
    State(state): State<AppState>,
    ctx: ProjectContext,
) -> Result<Json<ProjectWithMetrics>, AppError> {
    if let Some(entry) = state.project_cache.get(&ctx.project_id) {
        if entry.is_fresh() {
            return Ok(Json(entry.value.clone()));
        }
    }

    let project_fut = sqlx::query_as::<_, Project>(
        "SELECT id, slug, name, tagline, github_url, sponsor_url, theme_config, created_at, updated_at
         FROM projects WHERE id = $1",
    )
    .bind(ctx.project_id)
    .fetch_optional(&state.db);

    let metrics_fut = sqlx::query_as::<_, ProjectMetric>(
        "SELECT id, project_id, label, value, icon_key, display_order, updated_at
         FROM project_metrics
         WHERE project_id = $1
         ORDER BY display_order ASC",
    )
    .bind(ctx.project_id)
    .fetch_all(&state.db);

    let (project_opt, metrics) = tokio::try_join!(project_fut, metrics_fut)?;
    let project = project_opt.ok_or_else(|| AppError::NotFound("Project not found".to_string()))?;

    let result = ProjectWithMetrics { project, metrics };
    state
        .project_cache
        .insert(ctx.project_id, CachedEntry::new(result.clone()));

    Ok(Json(result))
}

#[utoipa::path(
    patch,
    path = "/api/metrics/{id}",
    tag = "Admin - Metrics",
    params(
        ("X-Project-Slug" = String, Header, description = "Project slug"),
        ("id" = Uuid, Path, description = "Metric ID")
    ),
    request_body = UpdateMetricRequest,
    responses(
        (status = 200, description = "Updated metric", body = ProjectMetric),
        (status = 401, description = "Unauthorized"),
        (status = 404, description = "Metric not found")
    )
)]
pub async fn update_metric(
    State(state): State<AppState>,
    _admin: AuthAdmin,
    ctx: ProjectContext,
    Path(metric_id): Path<Uuid>,
    Json(payload): Json<UpdateMetricRequest>,
) -> Result<Json<ProjectMetric>, AppError> {
    let metric: ProjectMetric = sqlx::query_as(
        "UPDATE project_metrics
         SET label = COALESCE($1, label),
             value = COALESCE($2, value),
             icon_key = COALESCE($3, icon_key),
             display_order = COALESCE($4, display_order),
             updated_at = NOW()
         WHERE id = $5 AND project_id = $6
         RETURNING id, project_id, label, value, icon_key, display_order, updated_at",
    )
    .bind(payload.label)
    .bind(payload.value)
    .bind(payload.icon_key)
    .bind(payload.display_order)
    .bind(metric_id)
    .bind(ctx.project_id)
    .fetch_optional(&state.db)
    .await?
    .ok_or_else(|| AppError::NotFound("Metric not found".to_string()))?;

    state.invalidate_tenant_cache(ctx.project_id);

    Ok(Json(metric))
}
