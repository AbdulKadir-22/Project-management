mod config;
mod error;
mod extractors;
mod models;
mod routes;
mod services;
mod state;

use std::{net::SocketAddr, str::FromStr, time::Duration};

use sqlx::postgres::{PgConnectOptions, PgPoolOptions};
use tokio::net::TcpListener;
use tracing_subscriber::{layer::SubscriberExt, util::SubscriberInitExt, EnvFilter};

use crate::{
    config::Config,
    services::{crypto::hash_password, tenant_cache::preload_tenants},
    state::AppState,
};

#[tokio::main]
async fn main() {
    dotenvy::dotenv().ok();

    tracing_subscriber::registry()
        .with(EnvFilter::try_from_default_env().unwrap_or_else(|_| "hub_backend=debug,tower_http=debug".into()))
        .with(tracing_subscriber::fmt::layer())
        .init();

    let config = Config::from_env().expect("Failed to load configuration");

    let connect_options = PgConnectOptions::from_str(&config.database_url)
        .expect("Invalid DATABASE_URL")
        .statement_cache_capacity(0);

    let pool = PgPoolOptions::new()
        .min_connections(2)
        .max_connections(20)
        .acquire_timeout(Duration::from_secs(15))
        .idle_timeout(Duration::from_secs(300))
        .test_before_acquire(false)
        .connect_with(connect_options)
        .await
        .expect("Failed to connect to PostgreSQL");

    tracing::info!("Running database migrations...");
    sqlx::migrate!("./migrations")
        .run(&pool)
        .await
        .expect("Failed to run database migrations");

    seed_initial_admin(&pool, &config).await;

    let state = AppState::new(pool, config.clone());

    let tenant_count = preload_tenants(&state.db, &state.tenant_cache)
        .await
        .expect("Failed to preload tenant cache");
    tracing::info!(tenant_count, "Preloaded tenant cache");

    let app = routes::create_router(state);

    let addr = SocketAddr::from(([0, 0, 0, 0], config.port));
    tracing::info!(%addr, "Starting hub-backend server");

    let listener = TcpListener::bind(addr)
        .await
        .expect("Failed to bind TCP listener");

    axum::serve(listener, app)
        .await
        .expect("Server error");
}

async fn seed_initial_admin(pool: &sqlx::PgPool, config: &Config) {
    let (Some(email), Some(password)) = (&config.admin_email, &config.admin_password) else {
        return;
    };

    let count: (i64,) = sqlx::query_as("SELECT COUNT(*) FROM admins")
        .fetch_one(pool)
        .await
        .expect("Failed to check admins table");

    if count.0 == 0 {
        let password_hash = hash_password(password).expect("Failed to hash initial admin password");
        sqlx::query("INSERT INTO admins (email, password_hash) VALUES ($1, $2)")
            .bind(email)
            .bind(password_hash)
            .execute(pool)
            .await
            .expect("Failed to seed initial admin");

        tracing::info!(email = %email, "Seeded initial admin account");
    }
}
