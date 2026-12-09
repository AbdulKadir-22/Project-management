use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use sqlx::FromRow;
use utoipa::ToSchema;
use uuid::Uuid;

use super::task::LinkedTaskSummary;

#[derive(Debug, Clone, Serialize, Deserialize, sqlx::Type, PartialEq, Eq, ToSchema)]
#[sqlx(type_name = "post_type", rename_all = "snake_case")]
#[serde(rename_all = "snake_case")]
pub enum PostType {
    Devlog,
    Milestone,
    Postmortem,
}

#[derive(Debug, Serialize, FromRow, ToSchema)]
pub struct Post {
    pub id: Uuid,
    pub project_id: Uuid,
    pub linked_task_id: Option<Uuid>,
    pub slug: String,
    pub title: String,
    pub excerpt: String,
    pub content_md: String,
    pub post_type: PostType,
    pub is_featured: bool,
    pub published: bool,
    pub read_time_min: i16,
    pub published_at: Option<DateTime<Utc>>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Serialize, FromRow, ToSchema)]
pub struct PostSummary {
    pub id: Uuid,
    pub slug: String,
    pub title: String,
    pub excerpt: String,
    pub post_type: PostType,
    pub is_featured: bool,
    pub published: bool,
    pub read_time_min: i16,
    pub published_at: Option<DateTime<Utc>>,
}

#[derive(Debug, Serialize, ToSchema)]
pub struct PostDetailResponse {
    #[serde(flatten)]
    pub post: Post,
    pub linked_task: Option<LinkedTaskSummary>,
}

#[derive(Debug, Deserialize)]
pub struct PostsQuery {
    #[serde(rename = "type")]
    pub post_type: Option<PostType>,
}

#[derive(Debug, Deserialize, ToSchema)]
pub struct CreatePostRequest {
    pub linked_task_id: Option<Uuid>,
    pub slug: String,
    pub title: String,
    pub excerpt: String,
    pub content_md: String,
    pub post_type: Option<PostType>,
    pub is_featured: Option<bool>,
    pub published: Option<bool>,
    pub read_time_min: Option<i16>,
}

#[derive(Debug, Deserialize, ToSchema)]
pub struct UpdatePostRequest {
    pub linked_task_id: Option<Uuid>,
    pub slug: Option<String>,
    pub title: Option<String>,
    pub excerpt: Option<String>,
    pub content_md: Option<String>,
    pub post_type: Option<PostType>,
    pub is_featured: Option<bool>,
    pub published: Option<bool>,
    pub read_time_min: Option<i16>,
}
