pub mod git;
pub mod editor;
pub mod notifications;
pub mod auth;
pub mod ai;
pub mod cicd;

use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct RepoMetadata {
    pub id: String,
    pub name: String,
    pub full_name: String,
    pub owner: String,
    pub description: Option<String>,
    pub html_url: String,
    pub clone_url: String,
    pub ssh_url: String,
    pub is_private: bool,
    pub visibility: String,
    pub default_branch: String,
    pub size: i64,
    pub language: Option<String>,
    pub organization: Option<String>,
    pub permissions: Option<String>,
    pub updated_at: String,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct UserProfile {
    pub id: String,
    pub username: String,
    pub display_name: Option<String>,
    pub avatar_url: Option<String>,
    pub provider: String,
}

/// Describe an outbound request failure without echoing the request URL.
/// `reqwest::Error`'s `Display` appends the URL, which for credentialed or
/// secret-bearing endpoints must not reach the console or exported logs.
pub fn transport_error(prefix: &str, e: &reqwest::Error) -> String {
    if e.is_timeout() { format!("{}: request timed out", prefix) }
    else if e.is_connect() { format!("{}: could not reach the host. Check your internet connection.", prefix) }
    else if e.is_redirect() { format!("{}: unexpected redirect", prefix) }
    else { format!("{}: request failed", prefix) }
}
