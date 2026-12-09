use axum::{
    async_trait,
    extract::FromRequestParts,
    http::{header::HOST, request::Parts, HeaderMap},
};
use uuid::Uuid;

use crate::{error::AppError, services::tenant_cache::resolve_project_id, state::AppState};

/// Resolved tenant context for the current request.
#[derive(Debug, Clone)]
pub struct ProjectContext {
    pub project_id: Uuid,
    pub slug: String,
}

/// Extract the project slug from `X-Project-Slug` header first, then fall back to `Host` subdomain.
pub fn extract_project_slug(headers: &HeaderMap) -> Result<String, AppError> {
    if let Some(val) = headers.get("x-project-slug") {
        let slug = val
            .to_str()
            .map_err(|_| AppError::BadRequest("Invalid X-Project-Slug header".to_string()))?
            .trim()
            .to_lowercase();
        if !slug.is_empty() {
            return Ok(slug);
        }
    }

    if let Some(host_val) = headers.get(HOST) {
        let host = host_val
            .to_str()
            .map_err(|_| AppError::BadRequest("Invalid Host header".to_string()))?
            .trim()
            .to_lowercase();

        // Strip port if present (e.g. "neargrab.localhost:3000" -> "neargrab.localhost")
        let host_without_port = host.split(':').next().unwrap_or(&host);

        if let Some(slug) = parse_subdomain(host_without_port) {
            return Ok(slug);
        }
    }

    Err(AppError::BadRequest(
        "Missing project context: provide X-Project-Slug header or a valid subdomain Host"
            .to_string(),
    ))
}

/// Parse a subdomain from a host without port.
/// Supports `*.abdulkadir.in` (e.g., `neargrab.abdulkadir.in` -> `neargrab`)
/// and `*.localhost` (e.g., `neargrab.localhost` -> `neargrab`).
fn parse_subdomain(host: &str) -> Option<String> {
    if let Some(sub) = host.strip_suffix(".abdulkadir.in") {
        let sub = sub.trim();
        if !sub.is_empty() && !sub.contains('.') {
            return Some(sub.to_string());
        }
    }

    if let Some(sub) = host.strip_suffix(".localhost") {
        let sub = sub.trim();
        if !sub.is_empty() && !sub.contains('.') {
            return Some(sub.to_string());
        }
    }

    None
}

#[async_trait]
impl FromRequestParts<AppState> for ProjectContext {
    type Rejection = AppError;

    async fn from_request_parts(
        parts: &mut Parts,
        state: &AppState,
    ) -> Result<Self, Self::Rejection> {
        let slug = extract_project_slug(&parts.headers)?;
        let project_id = resolve_project_id(&state.db, &state.tenant_cache, &slug).await?;
        Ok(ProjectContext { project_id, slug })
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use axum::http::HeaderValue;

    #[test]
    fn test_extract_slug_prefers_x_project_slug_header() {
        let mut headers = HeaderMap::new();
        headers.insert("x-project-slug", HeaderValue::from_static("skaur"));
        headers.insert(HOST, HeaderValue::from_static("neargrab.abdulkadir.in"));

        let slug = extract_project_slug(&headers).unwrap();
        assert_eq!(slug, "skaur");
    }

    #[test]
    fn test_extract_slug_from_prod_subdomain() {
        let mut headers = HeaderMap::new();
        headers.insert(HOST, HeaderValue::from_static("neargrab.abdulkadir.in"));
        assert_eq!(extract_project_slug(&headers).unwrap(), "neargrab");

        headers.insert(HOST, HeaderValue::from_static("beyond-sleep.abdulkadir.in:443"));
        assert_eq!(extract_project_slug(&headers).unwrap(), "beyond-sleep");
    }

    #[test]
    fn test_extract_slug_from_localhost_subdomain_with_port() {
        let mut headers = HeaderMap::new();
        headers.insert(HOST, HeaderValue::from_static("neargrab.localhost:3000"));
        assert_eq!(extract_project_slug(&headers).unwrap(), "neargrab");
    }

    #[test]
    fn test_extract_slug_rejects_bare_localhost_or_root_domain() {
        let mut headers = HeaderMap::new();
        headers.insert(HOST, HeaderValue::from_static("localhost:8080"));
        assert!(extract_project_slug(&headers).is_err());

        headers.insert(HOST, HeaderValue::from_static("abdulkadir.in"));
        assert!(extract_project_slug(&headers).is_err());
    }
}
