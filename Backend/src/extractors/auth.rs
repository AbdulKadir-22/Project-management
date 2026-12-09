use axum::{async_trait, extract::FromRequestParts, http::request::Parts};
use axum_extra::extract::CookieJar;
use uuid::Uuid;

use crate::{
    error::AppError,
    services::crypto::{verify_jwt, AUTH_COOKIE_NAME},
    state::AppState,
};

/// Authenticated admin identity extracted from the `HttpOnly` JWT cookie.
#[derive(Debug, Clone)]
pub struct AuthAdmin {
    pub admin_id: Uuid,
    pub email: String,
}

#[async_trait]
impl FromRequestParts<AppState> for AuthAdmin {
    type Rejection = AppError;

    async fn from_request_parts(
        parts: &mut Parts,
        state: &AppState,
    ) -> Result<Self, Self::Rejection> {
        let jar = CookieJar::from_headers(&parts.headers);
        let token = jar
            .get(AUTH_COOKIE_NAME)
            .map(|c| c.value().to_string())
            .ok_or_else(|| AppError::Unauthorized("Authentication required".to_string()))?;

        let claims = verify_jwt(&token, &state.config.jwt_secret)?;
        Ok(AuthAdmin {
            admin_id: claims.sub,
            email: claims.email,
        })
    }
}
