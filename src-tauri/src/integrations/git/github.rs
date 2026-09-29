use async_trait::async_trait;
use reqwest::header::{HeaderMap, HeaderValue, AUTHORIZATION, USER_AGENT};
use serde::Deserialize;
use super::{GitProvider, RepoMetadata, UserProfile, fetch_repo_path, RemoteRef};
use crate::integrations::transport_error;

pub struct GithubProvider;

#[derive(Deserialize)]
struct GithubUser {
    id: i64,
    login: String,
    name: Option<String>,
    avatar_url: Option<String>,
}

#[derive(Deserialize)]
struct GithubRepo {
    id: i64,
    name: String,
    full_name: String,
    owner: GithubRepoOwner,
    description: Option<String>,
    html_url: String,
    clone_url: String,
    ssh_url: String,
    private: bool,
    visibility: Option<String>,
    default_branch: String,
    size: u64,
    language: Option<String>,
    permissions: Option<GithubPermissions>,
    updated_at: String,
}

#[derive(Deserialize)]
struct GithubRepoOwner {
    login: String,
}

#[derive(Deserialize)]
struct GithubPermissions {
    admin: bool,
    push: bool,
    pull: bool,
}

impl GithubRepo {
    fn into_metadata(self) -> RepoMetadata {
        let perms_str = self.permissions.map(|p| {
            format!("admin:{},push:{},pull:{}", p.admin, p.push, p.pull)
        });
        RepoMetadata {
            id: self.id.to_string(),
            name: self.name,
            full_name: self.full_name,
            owner: self.owner.login.clone(),
            description: self.description,
            html_url: self.html_url,
            clone_url: self.clone_url,
            ssh_url: self.ssh_url,
            is_private: self.private,
            visibility: self.visibility.unwrap_or_else(|| if self.private { "private".into() } else { "public".into() }),
            default_branch: self.default_branch,
            size: self.size as i64,
            language: self.language,
            organization: Some(self.owner.login),
            permissions: perms_str,
            updated_at: self.updated_at,
        }
    }
}

#[async_trait]
impl GitProvider for GithubProvider {
    fn id(&self) -> &'static str { "github" }
    fn name(&self) -> &'static str { "GitHub" }

    async fn authenticate_pat(&self, token: &str) -> Result<UserProfile, String> {
        let client = reqwest::Client::new();
        let mut headers = HeaderMap::new();
        headers.insert(USER_AGENT, HeaderValue::from_static("GitPushStudio"));
        headers.insert(AUTHORIZATION, HeaderValue::from_str(&format!("token {}", token)).map_err(|e| e.to_string())?);

        let res = client.get("https://api.github.com/user")
            .headers(headers)
            .send()
            .await
            .map_err(|e| e.to_string())?;

        if !res.status().is_success() {
            return Err(format!("GitHub API error: {}", res.status()));
        }

        let user: GithubUser = res.json().await.map_err(|e| e.to_string())?;
        
        Ok(UserProfile {
            id: user.id.to_string(),
            username: user.login,
            display_name: user.name,
            avatar_url: user.avatar_url,
            provider: self.id().to_string(),
        })
    }

    async fn fetch_repositories(&self, token: &str) -> Result<Vec<RepoMetadata>, String> {
        let client = reqwest::Client::new();
        let mut headers = HeaderMap::new();
        headers.insert(USER_AGENT, HeaderValue::from_static("GitPushStudio"));
        headers.insert(AUTHORIZATION, HeaderValue::from_str(&format!("token {}", token)).map_err(|e| e.to_string())?);

        let res = client.get("https://api.github.com/user/repos?sort=updated&per_page=100")
            .headers(headers)
            .send()
            .await
            .map_err(|e| e.to_string())?;

        if !res.status().is_success() {
            return Err(format!("GitHub API error: {}", res.status()));
        }

        let repos: Vec<GithubRepo> = res.json().await.map_err(|e| e.to_string())?;
        
        Ok(repos.into_iter().map(|r| r.into_metadata()).collect())
    }

    /// Resolve a single repository and its permissions for the authenticated user.
    ///
    /// `GET /repos/{owner}/{repo}` returns a `permissions` object reflecting this
    /// token's actual access, which is what write-permission checks must use. An
    /// empty/absent `permissions` object means the token cannot see the repo at
    /// all, and is reported as such rather than as "read".
    async fn fetch_repository(&self, remote: &RemoteRef, token: &str) -> Result<RepoMetadata, String> {
        let client = reqwest::Client::new();
        let mut headers = HeaderMap::new();
        headers.insert(USER_AGENT, HeaderValue::from_static("GitPushStudio"));
        headers.insert(AUTHORIZATION, HeaderValue::from_str(&format!("token {}", token)).map_err(|e| e.to_string())?);

        let url = format!("https://api.github.com/repos/{}", fetch_repo_path(remote));
        let res = client.get(&url)
            .headers(headers)
            .send()
            .await
            .map_err(|e| transport_error("GitHub repository lookup", &e))?;

        match res.status() {
            s if s.is_success() => {}
            s if s.as_u16() == 404 => {
                return Err("GitHub returned 404 — the repository does not exist or this account cannot see it.".to_string());
            }
            s if s.as_u16() == 401 => {
                return Err("GitHub rejected the stored credentials (401). Reconnect the account.".to_string());
            }
            s if s.as_u16() == 403 => {
                return Err("GitHub denied the lookup (403). The token may lack access to this repository.".to_string());
            }
            s => return Err(format!("GitHub API error: {}", s)),
        }

        let repo: GithubRepo = res.json().await.map_err(|e| e.to_string())?;
        if repo.permissions.is_none() {
            return Err("GitHub returned no permissions for this repository; write access could not be confirmed.".to_string());
        }
        Ok(repo.into_metadata())
    }
}
