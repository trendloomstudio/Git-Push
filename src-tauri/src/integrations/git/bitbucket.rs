use async_trait::async_trait;
use super::{GitProvider, RepoMetadata, UserProfile};

pub struct BitbucketProvider;

#[async_trait]
impl GitProvider for BitbucketProvider {
    fn id(&self) -> &'static str { "bitbucket" }
    fn name(&self) -> &'static str { "Bitbucket" }

    async fn authenticate_pat(&self, _token: &str) -> Result<UserProfile, String> {
        // Stub for Bitbucket
        Err("Bitbucket integration is coming soon".to_string())
    }

    async fn fetch_repositories(&self, _token: &str) -> Result<Vec<RepoMetadata>, String> {
        Err("Bitbucket integration is coming soon".to_string())
    }
}
