use argon2::{
    password_hash::{rand_core::OsRng, PasswordHash, PasswordHasher, PasswordVerifier, SaltString},
    Argon2,
};
use chrono::{Duration, Utc};
use jsonwebtoken::{decode, encode, DecodingKey, EncodingKey, Header, Validation};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

use crate::error::AppError;

pub const AUTH_COOKIE_NAME: &str = "hub_auth";

/// JWT claims for the authenticated admin.
#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Claims {
    pub sub: Uuid,
    pub email: String,
    pub exp: usize,
    pub iat: usize,
}

/// Hash a plaintext password using Argon2id with a random salt.
pub fn hash_password(password: &str) -> Result<String, AppError> {
    let salt = SaltString::generate(&mut OsRng);
    let argon2 = Argon2::default();
    argon2
        .hash_password(password.as_bytes(), &salt)
        .map(|h| h.to_string())
        .map_err(|e| AppError::Internal(format!("Password hashing failed: {e}")))
}

/// Verify a plaintext password against an Argon2id PHC hash string.
pub fn verify_password(password: &str, password_hash: &str) -> Result<bool, AppError> {
    let parsed_hash = PasswordHash::new(password_hash)
        .map_err(|e| AppError::Internal(format!("Invalid password hash format: {e}")))?;

    Ok(Argon2::default()
        .verify_password(password.as_bytes(), &parsed_hash)
        .is_ok())
}

/// Create a signed HS256 JWT token valid for `ttl_hours`.
pub fn create_jwt(
    admin_id: Uuid,
    email: &str,
    secret: &str,
    ttl_hours: i64,
) -> Result<String, AppError> {
    let now = Utc::now();
    let exp = now + Duration::hours(ttl_hours);

    let claims = Claims {
        sub: admin_id,
        email: email.to_string(),
        iat: now.timestamp() as usize,
        exp: exp.timestamp() as usize,
    };

    encode(
        &Header::default(),
        &claims,
        &EncodingKey::from_secret(secret.as_bytes()),
    )
    .map_err(|e| AppError::Internal(format!("JWT creation failed: {e}")))
}

/// Verify and decode an HS256 JWT token.
pub fn verify_jwt(token: &str, secret: &str) -> Result<Claims, AppError> {
    decode::<Claims>(
        token,
        &DecodingKey::from_secret(secret.as_bytes()),
        &Validation::default(),
    )
    .map(|data| data.claims)
    .map_err(|_| AppError::Unauthorized("Invalid or expired token".to_string()))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_argon2_hash_and_verify() {
        let password = "super-secret-password-123";
        let hash = hash_password(password).expect("hashing should succeed");
        assert!(hash.starts_with("$argon2id$"));

        assert!(verify_password(password, &hash).expect("verify should succeed"));
        assert!(!verify_password("wrong-password", &hash).expect("verify should succeed"));
    }

    #[test]
    fn test_jwt_create_and_verify() {
        let admin_id = Uuid::new_v4();
        let email = "admin@abdulkadir.in";
        let secret = "test-jwt-secret-key";

        let token = create_jwt(admin_id, email, secret, 24).expect("jwt creation should succeed");
        let claims = verify_jwt(&token, secret).expect("jwt verification should succeed");

        assert_eq!(claims.sub, admin_id);
        assert_eq!(claims.email, email);
    }

    #[test]
    fn test_jwt_rejects_invalid_and_expired_tokens() {
        let admin_id = Uuid::new_v4();
        let secret = "test-jwt-secret-key";

        let token = create_jwt(admin_id, "admin@abdulkadir.in", secret, 24).unwrap();
        assert!(verify_jwt(&token, "wrong-secret").is_err());
        assert!(verify_jwt("not.a.jwt", secret).is_err());

        let expired_token = create_jwt(admin_id, "admin@abdulkadir.in", secret, -1).unwrap();
        assert!(verify_jwt(&expired_token, secret).is_err());
    }
}
