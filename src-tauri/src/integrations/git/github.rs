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
    name: String,
    full_name: String,
    owner: GithubRepoOwner,
    description: Option<String>,
    html_url: String,
    clone_url: String,
    private: bool,
    default_branch: String,
    updated_at: String,
}

#[derive(Deserialize)]
struct GithubRepoOwner {
    login: String,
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
        
        Ok(repos.into_iter().map(|r| RepoMetadata {
            name: r.name,
            full_name: r.full_name,
            owner: r.owner.login,
            description: r.description,
            html_url: r.html_url,
            clone_url: r.clone_url,
            is_private: r.private,
            default_branch: r.default_branch,
            updated_at: r.updated_at,
        }).collect())
    }
}
