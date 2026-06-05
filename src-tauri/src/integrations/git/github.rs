use async_trait::async_trait;
use reqwest::header::{HeaderMap, HeaderValue, AUTHORIZATION, USER_AGENT};
use serde::Deserialize;
use super::{GitProvider, RepoMetadata, UserProfile};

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
        
        Ok(repos.into_iter().map(|r| {
            let perms_str = r.permissions.map(|p| {
                format!("admin:{},push:{},pull:{}", p.admin, p.push, p.pull)
            });
            RepoMetadata {
                id: r.id.to_string(),
                name: r.name,
                full_name: r.full_name,
                owner: r.owner.login.clone(),
                description: r.description,
                html_url: r.html_url,
                clone_url: r.clone_url,
                ssh_url: r.ssh_url,
                is_private: r.private,
                visibility: r.visibility.unwrap_or_else(|| if r.private { "private" } else { "public" }.to_string()),
                default_branch: r.default_branch,
                size: r.size as i64,
                language: r.language,
                organization: Some(r.owner.login),
                permissions: perms_str,
                updated_at: r.updated_at,
            }
        }).collect())
    }
}
