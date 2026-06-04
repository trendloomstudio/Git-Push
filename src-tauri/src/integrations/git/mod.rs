pub mod github;
pub mod gitlab;
pub mod bitbucket;

use async_trait::async_trait;
use super::{RepoMetadata, UserProfile};

#[async_trait]
pub trait GitProvider: Send + Sync {
    fn id(&self) -> &'static str;
    fn name(&self) -> &'static str;
    
    async fn authenticate_pat(&self, token: &str) -> Result<UserProfile, String>;
    async fn fetch_repositories(&self, token: &str) -> Result<Vec<RepoMetadata>, String>;
    
    // Future expansion: OAuth
    // async fn get_oauth_url(&self) -> String;
    // async fn exchange_code(&self, code: &str) -> Result<String, String>;
}
