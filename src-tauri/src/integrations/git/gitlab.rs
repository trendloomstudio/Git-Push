use async_trait::async_trait;
use reqwest::header::{HeaderMap, HeaderValue, AUTHORIZATION, USER_AGENT};
use serde::Deserialize;
use super::{GitProvider, RepoMetadata, UserProfile};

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
    visibility: String,
    default_branch: Option<String>,
    last_activity_at: String,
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

        let res = client.get("https://gitlab.com/api/v4/projects?membership=true&simple=true&order_by=last_activity_at&per_page=100")
            .headers(headers)
            .send()
            .await
            .map_err(|e| e.to_string())?;

        if !res.status().is_success() {
            return Err(format!("GitLab API error: {}", res.status()));
        }

        let repos: Vec<GitlabRepo> = res.json().await.map_err(|e| e.to_string())?;
        
        Ok(repos.into_iter().map(|r| RepoMetadata {
            name: r.name,
            full_name: r.path_with_namespace.clone(),
            owner: r.path_with_namespace.split('/').next().unwrap_or("").to_string(),
            description: r.description,
            html_url: r.web_url,
            clone_url: r.http_url_to_repo,
            is_private: r.visibility != "public",
            default_branch: r.default_branch.unwrap_or_else(|| "main".into()),
            updated_at: r.last_activity_at,
        }).collect())
    }
}
