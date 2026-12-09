use axum::{extract::State, Json};
use axum_extra::extract::cookie::{Cookie, CookieJar, SameSite};
use serde::{Deserialize, Serialize};
use utoipa::ToSchema;
use uuid::Uuid;

use crate::{
    error::AppError,
    extractors::auth::AuthAdmin,
    services::crypto::{create_jwt, verify_password, AUTH_COOKIE_NAME},
    state::AppState,
};

#[derive(Debug, Deserialize, ToSchema)]
pub struct LoginRequest {
    pub email: String,
    pub password: String,
}

#[derive(Debug, Serialize, ToSchema)]
pub struct AuthMeResponse {
    pub email: String,
}

fn build_auth_cookie(token: String, state: &AppState, max_age_hours: i64) -> Cookie<'static> {
    let mut builder = Cookie::build((AUTH_COOKIE_NAME, token))
        .path("/")
        .http_only(true)
        .same_site(SameSite::Lax)
        .secure(state.config.cookie_secure)
        .max_age(
            std::time::Duration::from_secs((max_age_hours.max(0) * 3600) as u64)
                .try_into()
                .unwrap_or_default(),
        );

    if let Some(domain) = &state.config.cookie_domain {
        builder = builder.domain(domain.clone());
    }

    builder.build()
}

#[utoipa::path(
    post,
    path = "/api/auth/login",
    tag = "Auth",
    request_body = LoginRequest,
    responses(
        (status = 200, description = "Authenticated", body = AuthMeResponse),
        (status = 401, description = "Invalid credentials")
    )
)]
pub async fn login(
    State(state): State<AppState>,
    jar: CookieJar,
    Json(payload): Json<LoginRequest>,
) -> Result<(CookieJar, Json<AuthMeResponse>), AppError> {
    let row: Option<(Uuid, String, String)> =
        sqlx::query_as("SELECT id, email, password_hash FROM admins WHERE email = $1")
            .bind(payload.email.trim())
            .fetch_optional(&state.db)
            .await?;

    let (admin_id, email, password_hash) =
        row.ok_or_else(|| AppError::Unauthorized("Invalid credentials".to_string()))?;

    let valid = verify_password(&payload.password, &password_hash)?;
    if !valid {
        return Err(AppError::Unauthorized("Invalid credentials".to_string()));
    }

    let token = create_jwt(admin_id, &email, &state.config.jwt_secret, 24 * 7)?;
    let cookie = build_auth_cookie(token, &state, 24 * 7);

    Ok((jar.add(cookie), Json(AuthMeResponse { email })))
}

#[utoipa::path(
    post,
    path = "/api/auth/logout",
    tag = "Auth",
    responses(
        (status = 200, description = "Logged out")
    )
)]
pub async fn logout(State(state): State<AppState>, jar: CookieJar) -> CookieJar {
    let cookie = build_auth_cookie(String::new(), &state, 0);
    jar.remove(cookie)
}

#[utoipa::path(
    get,
    path = "/api/auth/me",
    tag = "Auth",
    responses(
        (status = 200, description = "Current admin", body = AuthMeResponse),
        (status = 401, description = "Unauthorized")
    )
)]
pub async fn me(admin: AuthAdmin) -> Json<AuthMeResponse> {
    Json(AuthMeResponse { email: admin.email })
}
