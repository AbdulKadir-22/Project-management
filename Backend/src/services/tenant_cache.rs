use dashmap::DashMap;
use sqlx::PgPool;
use uuid::Uuid;

use crate::error::AppError;

/// Load all project `slug -> id` mappings into the in-memory `DashMap`.
pub async fn preload_tenants(
    pool: &PgPool,
    cache: &DashMap<String, Uuid>,
) -> Result<usize, AppError> {
    let rows: Vec<(Uuid, String)> = sqlx::query_as("SELECT id, slug FROM projects")
        .fetch_all(pool)
        .await?;

    let count = rows.len();
    for (id, slug) in rows {
        cache.insert(slug, id);
    }

    Ok(count)
}

/// Resolve a project ID by slug, checking the in-memory cache first and falling back to PostgreSQL.
pub async fn resolve_project_id(
    pool: &PgPool,
    cache: &DashMap<String, Uuid>,
    slug: &str,
) -> Result<Uuid, AppError> {
    if let Some(entry) = cache.get(slug) {
        return Ok(*entry.value());
    }

    let row: Option<(Uuid,)> = sqlx::query_as("SELECT id FROM projects WHERE slug = $1")
        .bind(slug)
        .fetch_optional(pool)
        .await?;

    match row {
        Some((id,)) => {
            cache.insert(slug.to_string(), id);
            Ok(id)
        }
        None => Err(AppError::NotFound(format!("Project '{slug}' not found"))),
    }
}
