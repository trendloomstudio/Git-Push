use async_trait::async_trait;
use reqwest::header::{HeaderMap, HeaderValue, AUTHORIZATION, USER_AGENT};
use serde::Deserialize;
use super::{GitProvider, RepoMetadata, UserProfile, fetch_repo_path, RemoteRef};
use crate::integrations::transport_error;

pub struct GitlabProvider;

#[derive(Deserialize)]
struct GitlabUser {
    id: i64,
    username: String,
    name: String,
    avatar_url: Option<String>,
}

#[derive(Deserialize)]
struct GitlabRepo {
    id: i64,
    name: String,
    path_with_namespace: String,
    description: Option<String>,
    web_url: String,
    http_url_to_repo: String,
    ssh_url_to_repo: Option<String>,
    visibility: String,
    default_branch: Option<String>,
    last_activity_at: String,
    statistics: Option<GitlabStats>,
    permissions: Option<GitlabPermissions>,
}

#[derive(Deserialize)]
struct GitlabStats {
    repository_size: u64,
}

#[derive(Deserialize)]
struct GitlabPermissions {
    project_access: Option<GitlabAccess>,
    group_access: Option<GitlabAccess>,
}

#[derive(Deserialize)]
struct GitlabAccess {
    access_level: i32,
}

#[async_trait]
impl GitProvider for GitlabProvider {
    fn id(&self) -> &'static str { "gitlab" }
    fn name(&self) -> &'static str { "GitLab" }

    async fn authenticate_pat(&self, token: &str) -> Result<UserProfile, String> {
        let client = reqwest::Client::new();
        let mut headers = HeaderMap::new();
        headers.insert(USER_AGENT, HeaderValue::from_static("GitPushStudio"));
        headers.insert(AUTHORIZATION, HeaderValue::from_str(&format!("Bearer {}", token)).map_err(|e| e.to_string())?);

        let res = client.get("https://gitlab.com/api/v4/user")
            .headers(headers)
            .send()
            .await
            .map_err(|e| e.to_string())?;

        if !res.status().is_success() {
            return Err(format!("GitLab API error: {}", res.status()));
        }

        let user: GitlabUser = res.json().await.map_err(|e| e.to_string())?;
        
        Ok(UserProfile {
            id: user.id.to_string(),
            username: user.username,
            display_name: Some(user.name),
            avatar_url: user.avatar_url,
            provider: self.id().to_string(),
        })
    }

    async fn fetch_repositories(&self, token: &str) -> Result<Vec<RepoMetadata>, String> {
        let client = reqwest::Client::new();
        let mut headers = HeaderMap::new();
        headers.insert(USER_AGENT, HeaderValue::from_static("GitPushStudio"));
        headers.insert(AUTHORIZATION, HeaderValue::from_str(&format!("Bearer {}", token)).map_err(|e| e.to_string())?);

        let res = client.get("https://gitlab.com/api/v4/projects?membership=true&simple=false&statistics=true&order_by=last_activity_at&per_page=100")
            .headers(headers)
            .send()
            .await
            .map_err(|e| e.to_string())?;

        if !res.status().is_success() {
            return Err(format!("GitLab API error: {}", res.status()));
        }

        let repos: Vec<GitlabRepo> = res.json().await.map_err(|e| e.to_string())?;
        
        Ok(repos.into_iter().map(|r| {
            let perms_val = match r.permissions {
                Some(p) => {
                    let level = p.project_access.or(p.group_access).map(|a| a.access_level).unwrap_or(0);
                    format!("access_level:{}", level)
                }
                None => "access_level:0".to_string(),
            };
            RepoMetadata {
                id: r.id.to_string(),
                name: r.name,
                full_name: r.path_with_namespace.clone(),
                owner: r.path_with_namespace.split('/').next().unwrap_or("").to_string(),
                description: r.description,
                html_url: r.web_url,
                clone_url: r.http_url_to_repo,
                ssh_url: r.ssh_url_to_repo.unwrap_or_default(),
                is_private: r.visibility != "public",
                visibility: r.visibility,
                default_branch: r.default_branch.unwrap_or_else(|| "main".into()),
                size: r.statistics.map(|s| s.repository_size / 1024).unwrap_or(0) as i64, // convert bytes to KB to match GitHub
                language: None,
                organization: r.path_with_namespace.split('/').next().map(|s| s.to_string()),
                permissions: Some(perms_val),
                updated_at: r.last_activity_at,
            }
        }).collect())
    }

    /// Resolve a single project and its access level for the authenticated user.
    async fn fetch_repository(&self, remote: &RemoteRef, token: &str) -> Result<RepoMetadata, String> {
        let client = reqwest::Client::new();
        let mut headers = HeaderMap::new();
        headers.insert(USER_AGENT, HeaderValue::from_static("GitPushStudio"));
        headers.insert(AUTHORIZATION, HeaderValue::from_str(&format!("Bearer {}", token)).map_err(|e| e.to_string())?);

        let url = format!("https://gitlab.com/api/v4/projects/{}?statistics=true", fetch_repo_path(remote));
        let res = client.get(&url)
            .headers(headers)
            .send()
            .await
            .map_err(|e| transport_error("GitLab project lookup", &e))?;

        match res.status() {
            s if s.is_success() => {}
            s if s.as_u16() == 404 => {
                return Err("GitLab returned 404 — the project does not exist or this account cannot see it.".to_string());
            }
            s if s.as_u16() == 401 => {
                return Err("GitLab rejected the stored credentials (401). Reconnect the account.".to_string());
            }
            s if s.as_u16() == 403 => {
                return Err("GitLab denied the lookup (403). The token may lack access to this project.".to_string());
            }
            s => return Err(format!("GitLab API error: {}", s)),
        }

        let r: GitlabRepo = res.json().await.map_err(|e| e.to_string())?;
        let perms_val = match r.permissions {
            Some(p) => {
                let level = p.project_access.or(p.group_access).map(|a| a.access_level).unwrap_or(0);
                format!("access_level:{}", level)
            }
            None => return Err(
                "GitLab returned no permissions for this project; write access could not be confirmed."
                    .to_string(),
            ),
        };

        Ok(RepoMetadata {
            id: r.id.to_string(),
            name: r.name,
            full_name: r.path_with_namespace.clone(),
            owner: r.path_with_namespace.split('/').next().unwrap_or("").to_string(),
            description: r.description,
            html_url: r.web_url,
            clone_url: r.http_url_to_repo,
            ssh_url: r.ssh_url_to_repo.unwrap_or_default(),
            is_private: r.visibility != "public",
            visibility: r.visibility,
            default_branch: r.default_branch.unwrap_or_else(|| "main".into()),
            size: r.statistics.map(|s| s.repository_size / 1024).unwrap_or(0) as i64,
            language: None,
            organization: r.path_with_namespace.split('/').next().map(|s| s.to_string()),
            permissions: Some(perms_val),
            updated_at: r.last_activity_at,
        })
    }
}
