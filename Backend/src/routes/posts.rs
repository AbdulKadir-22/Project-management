use axum::{
    extract::{Path, Query, State},
    http::StatusCode,
    Json,
};
use chrono::Utc;
use uuid::Uuid;

use crate::{
    error::AppError,
    extractors::{auth::AuthAdmin, tenant::ProjectContext},
    models::{
        post::{
            CreatePostRequest, Post, PostDetailResponse, PostSummary, PostType, PostsQuery,
            UpdatePostRequest,
        },
        task::{LinkedTaskSummary, TaskStatus},
    },
    state::AppState,
};

#[derive(sqlx::FromRow)]
struct PostWithTaskRow {
    id: Uuid,
    project_id: Uuid,
    linked_task_id: Option<Uuid>,
    slug: String,
    title: String,
    excerpt: String,
    content_md: String,
    post_type: PostType,
    is_featured: bool,
    published: bool,
    read_time_min: i16,
    published_at: Option<chrono::DateTime<Utc>>,
    created_at: chrono::DateTime<Utc>,
    updated_at: chrono::DateTime<Utc>,
    task_id: Option<Uuid>,
    task_key: Option<String>,
    task_title: Option<String>,
    task_status: Option<TaskStatus>,
    task_pr_label: Option<String>,
}

#[utoipa::path(
    get,
    path = "/api/posts",
    tag = "Posts",
    params(
        ("X-Project-Slug" = String, Header, description = "Project slug"),
        ("type" = Option<PostType>, Query, description = "Optional post type filter")
    ),
    responses(
        (status = 200, description = "Published posts", body = Vec<PostSummary>)
    )
)]
pub async fn list_published_posts(
    State(state): State<AppState>,
    ctx: ProjectContext,
    Query(query): Query<PostsQuery>,
) -> Result<Json<Vec<PostSummary>>, AppError> {
    let posts: Vec<PostSummary> = if let Some(post_type) = query.post_type {
        sqlx::query_as(
            "SELECT id, slug, title, excerpt, post_type, is_featured, published,
                    read_time_min, published_at
             FROM posts
             WHERE project_id = $1 AND published = true AND post_type = $2
             ORDER BY published_at DESC NULLS LAST, created_at DESC",
        )
        .bind(ctx.project_id)
        .bind(post_type)
        .fetch_all(&state.db)
        .await?
    } else {
        sqlx::query_as(
            "SELECT id, slug, title, excerpt, post_type, is_featured, published,
                    read_time_min, published_at
             FROM posts
             WHERE project_id = $1 AND published = true
             ORDER BY published_at DESC NULLS LAST, created_at DESC",
        )
        .bind(ctx.project_id)
        .fetch_all(&state.db)
        .await?
    };

    Ok(Json(posts))
}

#[utoipa::path(
    get,
    path = "/api/posts/{slug}",
    tag = "Posts",
    params(
        ("X-Project-Slug" = String, Header, description = "Project slug"),
        ("slug" = String, Path, description = "Post slug")
    ),
    responses(
        (status = 200, description = "Published post detail", body = PostDetailResponse),
        (status = 404, description = "Post not found")
    )
)]
pub async fn get_published_post_by_slug(
    State(state): State<AppState>,
    ctx: ProjectContext,
    Path(slug): Path<String>,
) -> Result<Json<PostDetailResponse>, AppError> {
    let row: PostWithTaskRow = sqlx::query_as(
        "SELECT p.id, p.project_id, p.linked_task_id, p.slug, p.title, p.excerpt, p.content_md,
                p.post_type, p.is_featured, p.published, p.read_time_min, p.published_at,
                p.created_at, p.updated_at,
                t.id AS task_id, t.task_key AS task_key, t.title AS task_title,
                t.status AS task_status, t.pr_label AS task_pr_label
         FROM posts p
         LEFT JOIN tasks t
           ON t.id = p.linked_task_id AND t.project_id = p.project_id
         WHERE p.project_id = $1 AND p.slug = $2 AND p.published = true",
    )
    .bind(ctx.project_id)
    .bind(slug)
    .fetch_optional(&state.db)
    .await?
    .ok_or_else(|| AppError::NotFound("Post not found".to_string()))?;

    let post = Post {
        id: row.id,
        project_id: row.project_id,
        linked_task_id: row.linked_task_id,
        slug: row.slug,
        title: row.title,
        excerpt: row.excerpt,
        content_md: row.content_md,
        post_type: row.post_type,
        is_featured: row.is_featured,
        published: row.published,
        read_time_min: row.read_time_min,
        published_at: row.published_at,
        created_at: row.created_at,
        updated_at: row.updated_at,
    };

    let linked_task = match (row.task_id, row.task_key, row.task_title, row.task_status) {
        (Some(id), Some(task_key), Some(title), Some(status)) => Some(LinkedTaskSummary {
            id,
            task_key,
            title,
            status,
            pr_label: row.task_pr_label,
        }),
        _ => None,
    };

    Ok(Json(PostDetailResponse { post, linked_task }))
}

#[utoipa::path(
    get,
    path = "/api/admin/posts",
    tag = "Admin - Posts",
    params(("X-Project-Slug" = String, Header, description = "Project slug")),
    responses(
        (status = 200, description = "All posts including drafts", body = Vec<PostSummary>),
        (status = 401, description = "Unauthorized")
    )
)]
pub async fn list_admin_posts(
    State(state): State<AppState>,
    _admin: AuthAdmin,
    ctx: ProjectContext,
) -> Result<Json<Vec<PostSummary>>, AppError> {
    let posts: Vec<PostSummary> = sqlx::query_as(
        "SELECT id, slug, title, excerpt, post_type, is_featured, published,
                read_time_min, published_at
         FROM posts
         WHERE project_id = $1
         ORDER BY created_at DESC",
    )
    .bind(ctx.project_id)
    .fetch_all(&state.db)
    .await?;

    Ok(Json(posts))
}

#[utoipa::path(
    post,
    path = "/api/posts",
    tag = "Admin - Posts",
    params(("X-Project-Slug" = String, Header, description = "Project slug")),
    request_body = CreatePostRequest,
    responses(
        (status = 201, description = "Post created", body = Post),
        (status = 401, description = "Unauthorized")
    )
)]
pub async fn create_post(
    State(state): State<AppState>,
    _admin: AuthAdmin,
    ctx: ProjectContext,
    Json(payload): Json<CreatePostRequest>,
) -> Result<(StatusCode, Json<Post>), AppError> {
    let post_type = payload.post_type.unwrap_or(PostType::Devlog);
    let is_featured = payload.is_featured.unwrap_or(false);
    let published = payload.published.unwrap_or(false);
    let read_time_min = payload.read_time_min.unwrap_or(3);
    let published_at = if published { Some(Utc::now()) } else { None };

    let post: Post = sqlx::query_as(
        "INSERT INTO posts (
            project_id, linked_task_id, slug, title, excerpt, content_md,
            post_type, is_featured, published, read_time_min, published_at
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
         RETURNING id, project_id, linked_task_id, slug, title, excerpt, content_md,
                   post_type, is_featured, published, read_time_min, published_at,
                   created_at, updated_at",
    )
    .bind(ctx.project_id)
    .bind(payload.linked_task_id)
    .bind(payload.slug)
    .bind(payload.title)
    .bind(payload.excerpt)
    .bind(payload.content_md)
    .bind(post_type)
    .bind(is_featured)
    .bind(published)
    .bind(read_time_min)
    .bind(published_at)
    .fetch_one(&state.db)
    .await?;

    Ok((StatusCode::CREATED, Json(post)))
}

#[utoipa::path(
    patch,
    path = "/api/posts/{id}",
    tag = "Admin - Posts",
    params(
        ("X-Project-Slug" = String, Header, description = "Project slug"),
        ("id" = Uuid, Path, description = "Post ID")
    ),
    request_body = UpdatePostRequest,
    responses(
        (status = 200, description = "Post updated", body = Post),
        (status = 401, description = "Unauthorized"),
        (status = 404, description = "Post not found")
    )
)]
pub async fn update_post(
    State(state): State<AppState>,
    _admin: AuthAdmin,
    ctx: ProjectContext,
    Path(post_id): Path<Uuid>,
    Json(payload): Json<UpdatePostRequest>,
) -> Result<Json<Post>, AppError> {
    let post: Post = sqlx::query_as(
        "UPDATE posts
         SET linked_task_id = COALESCE($1, linked_task_id),
             slug = COALESCE($2, slug),
             title = COALESCE($3, title),
             excerpt = COALESCE($4, excerpt),
             content_md = COALESCE($5, content_md),
             post_type = COALESCE($6, post_type),
             is_featured = COALESCE($7, is_featured),
             published = COALESCE($8, published),
             read_time_min = COALESCE($9, read_time_min),
             published_at = CASE
                 WHEN $8 = true AND published_at IS NULL THEN NOW()
                 ELSE published_at
             END,
             updated_at = NOW()
         WHERE id = $10 AND project_id = $11
         RETURNING id, project_id, linked_task_id, slug, title, excerpt, content_md,
                   post_type, is_featured, published, read_time_min, published_at,
                   created_at, updated_at",
    )
    .bind(payload.linked_task_id)
    .bind(payload.slug)
    .bind(payload.title)
    .bind(payload.excerpt)
    .bind(payload.content_md)
    .bind(payload.post_type)
    .bind(payload.is_featured)
    .bind(payload.published)
    .bind(payload.read_time_min)
    .bind(post_id)
    .bind(ctx.project_id)
    .fetch_optional(&state.db)
    .await?
    .ok_or_else(|| AppError::NotFound("Post not found".to_string()))?;

    Ok(Json(post))
}

#[utoipa::path(
    delete,
    path = "/api/posts/{id}",
    tag = "Admin - Posts",
    params(
        ("X-Project-Slug" = String, Header, description = "Project slug"),
        ("id" = Uuid, Path, description = "Post ID")
    ),
    responses(
        (status = 204, description = "Post deleted"),
        (status = 401, description = "Unauthorized"),
        (status = 404, description = "Post not found")
    )
)]
pub async fn delete_post(
    State(state): State<AppState>,
    _admin: AuthAdmin,
    ctx: ProjectContext,
    Path(post_id): Path<Uuid>,
) -> Result<StatusCode, AppError> {
    let result = sqlx::query("DELETE FROM posts WHERE id = $1 AND project_id = $2")
        .bind(post_id)
        .bind(ctx.project_id)
        .execute(&state.db)
        .await?;

    if result.rows_affected() == 0 {
        return Err(AppError::NotFound("Post not found".to_string()));
    }

    Ok(StatusCode::NO_CONTENT)
}
