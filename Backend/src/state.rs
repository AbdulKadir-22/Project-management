use std::{
    sync::Arc,
    time::{Duration, Instant},
};

use dashmap::DashMap;
use sqlx::PgPool;
use uuid::Uuid;

use crate::{
    config::Config,
    models::{project::ProjectWithMetrics, task::Task},
};

pub const READ_CACHE_TTL: Duration = Duration::from_secs(30);

#[derive(Clone)]
pub struct CachedEntry<T> {
    pub value: T,
    pub inserted_at: Instant,
}

impl<T: Clone> CachedEntry<T> {
    pub fn new(value: T) -> Self {
        Self {
            value,
            inserted_at: Instant::now(),
        }
    }

    pub fn is_fresh(&self) -> bool {
        self.inserted_at.elapsed() < READ_CACHE_TTL
    }
}

/// Shared application state available to all handlers and extractors.
#[derive(Clone)]
pub struct AppState {
    pub db: PgPool,
    pub config: Arc<Config>,
    pub tenant_cache: Arc<DashMap<String, Uuid>>,
    pub project_cache: Arc<DashMap<Uuid, CachedEntry<ProjectWithMetrics>>>,
    pub board_cache: Arc<DashMap<Uuid, CachedEntry<Vec<Task>>>>,
}

impl AppState {
    pub fn new(db: PgPool, config: Config) -> Self {
        Self {
            db,
            config: Arc::new(config),
            tenant_cache: Arc::new(DashMap::new()),
            project_cache: Arc::new(DashMap::new()),
            board_cache: Arc::new(DashMap::new()),
        }
    }

    pub fn invalidate_tenant_cache(&self, project_id: Uuid) {
        self.project_cache.remove(&project_id);
        self.board_cache.remove(&project_id);
    }
}
