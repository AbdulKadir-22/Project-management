use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use sqlx::FromRow;
use utoipa::ToSchema;
use uuid::Uuid;

#[derive(Debug, Clone, Serialize, Deserialize, sqlx::Type, PartialEq, Eq, ToSchema)]
#[sqlx(type_name = "task_status", rename_all = "snake_case")]
#[serde(rename_all = "snake_case")]
pub enum TaskStatus {
    Todo,
    InProgress,
    InReview,
    Done,
}

#[derive(Debug, Clone, Serialize, Deserialize, sqlx::Type, PartialEq, Eq, ToSchema)]
#[sqlx(type_name = "task_priority", rename_all = "snake_case")]
#[serde(rename_all = "snake_case")]
pub enum TaskPriority {
    Low,
    Medium,
    High,
}

#[derive(Debug, Clone, Serialize, FromRow, ToSchema)]
pub struct Task {
    pub id: Uuid,
    pub project_id: Uuid,
    pub task_key: String,
    pub title: String,
    pub description: Option<String>,
    pub status: TaskStatus,
    pub tag: String,
    pub priority: TaskPriority,
    pub progress_pct: i16,
    pub position: f64,
    pub pr_label: Option<String>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Serialize, FromRow, ToSchema)]
pub struct LinkedTaskSummary {
    pub id: Uuid,
    pub task_key: String,
    pub title: String,
    pub status: TaskStatus,
    pub pr_label: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct BoardQuery {
    pub tag: Option<String>,
}

#[derive(Debug, Deserialize, ToSchema)]
pub struct CreateTaskRequest {
    pub task_key: String,
    pub title: String,
    pub description: Option<String>,
    pub status: Option<TaskStatus>,
    pub tag: String,
    pub priority: Option<TaskPriority>,
    pub progress_pct: Option<i16>,
    pub position: Option<f64>,
    pub pr_label: Option<String>,
}

#[derive(Debug, Deserialize, ToSchema)]
pub struct UpdateTaskRequest {
    pub task_key: Option<String>,
    pub title: Option<String>,
    pub description: Option<String>,
    pub status: Option<TaskStatus>,
    pub tag: Option<String>,
    pub priority: Option<TaskPriority>,
    pub progress_pct: Option<i16>,
    pub pr_label: Option<String>,
}

#[derive(Debug, Deserialize, ToSchema)]
pub struct MoveTaskRequest {
    pub status: TaskStatus,
    pub position: f64,
}
