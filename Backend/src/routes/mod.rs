pub mod auth;
pub mod health;
pub mod posts;
pub mod project;
pub mod tasks;

use axum::{
    extract::Request,
    http::{header, HeaderValue, Method},
    middleware::{self, Next},
    response::Response,
    routing::{get, patch, post},
    Router,
};
use tower_http::{
    compression::CompressionLayer,
    cors::{AllowOrigin, CorsLayer},
    trace::TraceLayer,
};
use utoipa::OpenApi;
use utoipa_swagger_ui::SwaggerUi;

use crate::state::AppState;

#[derive(OpenApi)]
#[openapi(
    paths(
        health::health_check,
        auth::login,
        auth::logout,
        auth::me,
        project::get_project,
        project::update_metric,
        tasks::get_board,
        tasks::create_task,
        tasks::update_task,
        tasks::move_task,
        tasks::delete_task,
        posts::list_published_posts,
        posts::get_published_post_by_slug,
        posts::list_admin_posts,
        posts::create_post,
        posts::update_post,
        posts::delete_post,
    ),
    info(
        title = "hub-backend API",
        version = "0.1.0",
        description = "Multi-tenant build-in-public project hub API"
    )
)]
pub struct ApiDoc;

/// Build the Axum application router with all routes, CORS, tracing, and compression.
pub fn create_router(state: AppState) -> Router {
    let cors = CorsLayer::new()
        .allow_origin(AllowOrigin::predicate(|origin: &HeaderValue, _| {
            let Ok(origin_str) = origin.to_str() else {
                return false;
            };
            is_allowed_origin(origin_str)
        }))
        .allow_methods([
            Method::GET,
            Method::POST,
            Method::PATCH,
            Method::DELETE,
            Method::OPTIONS,
        ])
        .allow_headers([
            header::CONTENT_TYPE,
            header::AUTHORIZATION,
            header::HeaderName::from_static("x-project-slug"),
        ])
        .allow_credentials(true);

    Router::new()
        // Health
        .route("/api/health", get(health::health_check))
        // Auth (Global)
        .route("/api/auth/login", post(auth::login))
        .route("/api/auth/logout", post(auth::logout))
        .route("/api/auth/me", get(auth::me))
        // Public (Tenant-Scoped)
        .route("/api/project", get(project::get_project))
        .route("/api/board", get(tasks::get_board))
        .route("/api/posts", get(posts::list_published_posts).post(posts::create_post))
        .route(
            "/api/posts/:slug",
            get(posts::get_published_post_by_slug)
                .patch(posts::update_post)
                .delete(posts::delete_post),
        )
        // Admin (Protected by AuthAdmin + ProjectContext)
        .route("/api/tasks", post(tasks::create_task))
        .route("/api/tasks/:id", patch(tasks::update_task).delete(tasks::delete_task))
        .route("/api/tasks/:id/move", patch(tasks::move_task))
        .route("/api/admin/posts", get(posts::list_admin_posts))
        .route("/api/metrics/:id", patch(project::update_metric))
        .merge(SwaggerUi::new("/swagger-ui").url("/api-docs/openapi.json", ApiDoc::openapi()))
        .layer(middleware::from_fn(public_cache_headers))
        .layer(CompressionLayer::new())
        .layer(TraceLayer::new_for_http())
        .layer(cors)
        .with_state(state)
}

async fn public_cache_headers(req: Request, next: Next) -> Response {
    let is_public_get = req.method() == Method::GET
        && matches!(
            req.uri().path(),
            "/api/project" | "/api/board" | "/api/posts"
        )
        || (req.method() == Method::GET && req.uri().path().starts_with("/api/posts/"));

    let mut res = next.run(req).await;
    if is_public_get && res.status().is_success() {
        res.headers_mut().insert(
            header::CACHE_CONTROL,
            HeaderValue::from_static("public, max-age=30, stale-while-revalidate=60"),
        );
    }
    res
}

fn is_allowed_origin(origin: &str) -> bool {
    if origin == "https://abdulkadir.in"
        || (origin.starts_with("https://") && origin.ends_with(".abdulkadir.in"))
    {
        return true;
    }

    if origin == "http://localhost" || origin.starts_with("http://localhost:5173") {
        return true;
    }

    false
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::config::Config;
    use axum::{body::Body, http::Request, http::StatusCode};
    use http_body_util::BodyExt;
    use sqlx::postgres::PgPoolOptions;
    use tower::ServiceExt;

    #[tokio::test]
    async fn test_health_endpoint_returns_ok() {
        let pool = PgPoolOptions::new()
            .connect_lazy("postgres://user:pass@localhost:5432/hub_db")
            .expect("lazy pool should construct without live DB");

        let config = Config {
            database_url: "postgres://user:pass@localhost:5432/hub_db".to_string(),
            port: 8080,
            jwt_secret: "test-secret".to_string(),
            cookie_domain: None,
            cookie_secure: false,
            admin_email: None,
            admin_password: None,
        };

        let app = create_router(AppState::new(pool, config));

        let response = app
            .oneshot(
                Request::builder()
                    .uri("/api/health")
                    .body(Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap();

        assert_eq!(response.status(), StatusCode::OK);

        let body = response.into_body().collect().await.unwrap().to_bytes();
        let json: serde_json::Value = serde_json::from_slice(&body).unwrap();
        assert_eq!(json, serde_json::json!({ "status": "ok" }));
    }
}
