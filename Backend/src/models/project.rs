use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use sqlx::FromRow;
use utoipa::ToSchema;
use uuid::Uuid;

#[derive(Debug, Clone, Serialize, FromRow, ToSchema)]
pub struct Project {
    pub id: Uuid,
    pub slug: String,
    pub name: String,
    pub tagline: String,
    pub github_url: Option<String>,
    pub sponsor_url: Option<String>,
    pub theme_config: serde_json::Value,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, FromRow, ToSchema)]
pub struct ProjectMetric {
    pub id: Uuid,
    pub project_id: Uuid,
    pub label: String,
    pub value: String,
    pub icon_key: String,
    pub display_order: i16,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, ToSchema)]
pub struct ProjectWithMetrics {
    #[serde(flatten)]
    pub project: Project,
    pub metrics: Vec<ProjectMetric>,
}

#[derive(Debug, Deserialize, ToSchema)]
pub struct UpdateMetricRequest {
    pub label: Option<String>,
    pub value: Option<String>,
    pub icon_key: Option<String>,
    pub display_order: Option<i16>,
}
