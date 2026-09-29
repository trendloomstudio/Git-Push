pub mod github;
pub mod gitlab;
pub mod bitbucket;

use async_trait::async_trait;
use super::{RepoMetadata, UserProfile};
use url::Url;

/// A provider + `owner/repo` pair parsed from a Git remote URL.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct RemoteRef {
    pub provider: String,
    pub owner: String,
    pub repo: String,
}

/// Parse a Git remote into its provider and `owner/repo` path.
///
/// Supports `https://host/owner/repo[.git]`, `ssh://git@host/owner/repo`, and the
/// SCP-like `git@host:owner/repo.git` form. The host is matched after parsing
/// rather than by substring, so a lookalike host cannot match a known provider.
pub fn parse_remote(remote: &str) -> Option<RemoteRef> {
    let r = remote.trim();
    if r.is_empty() { return None; }

    let (host, path) = match Url::parse(r) {
        Ok(u) => (u.host_str()?.to_ascii_lowercase(), u.path().to_string()),
        // SCP-like form: not parseable as a URL
        Err(_) => {
            let (authority, path) = r.split_once(':')?;
            let host = authority.rsplit('@').next()?.to_ascii_lowercase();
            (host, path.to_string())
        }
    };

    let provider = match host.as_str() {
        "github.com" | "www.github.com" => "github",
        "gitlab.com" | "www.gitlab.com" => "gitlab",
        "bitbucket.org" | "www.bitbucket.org" => "bitbucket",
        _ => return None,
    };

    let mut parts = path.split('/').filter(|s| !s.is_empty());
    let owner = parts.next()?.to_string();
    let repo = parts.next()?.trim_end_matches(".git").to_string();
    if owner.is_empty() || repo.is_empty() { return None; }

    Some(RemoteRef { provider: provider.to_string(), owner, repo })
}

/// Percent-encode each path segment of an `owner/repo` pair for a provider API path.
pub fn fetch_repo_path(remote: &RemoteRef) -> String {
    let enc = |s: &str| {
        s.bytes()
            .map(|b| match b {
                b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => {
                    (b as char).to_string()
                }
                _ => format!("%{:02X}", b),
            })
            .collect::<String>()
    };
    format!("{}/{}", enc(&remote.owner), enc(&remote.repo))
}

#[async_trait]
pub trait GitProvider: Send + Sync {
    fn id(&self) -> &'static str;
    fn name(&self) -> &'static str;
    
    async fn authenticate_pat(&self, token: &str) -> Result<UserProfile, String>;
    async fn fetch_repositories(&self, token: &str) -> Result<Vec<RepoMetadata>, String>;

    /// Fetch metadata and permissions for a single repository. Used to resolve
    /// write access for a local clone that is not (yet) in the local cache.
    async fn fetch_repository(&self, _remote: &RemoteRef, _token: &str) -> Result<RepoMetadata, String> {
        Err(format!("{} does not support single-repository lookups", self.name()))
    }
    
    // Future expansion: OAuth
    // async fn get_oauth_url(&self) -> String;
    // async fn exchange_code(&self, code: &str) -> Result<String, String>;
}

#[cfg(test)]
mod tests {
    use super::*;

    fn expect(remote: &str, provider: &str, owner: &str, repo: &str) {
        let r = parse_remote(remote)
            .unwrap_or_else(|| panic!("failed to parse {remote:?}"));
        assert_eq!(r.provider, provider, "provider for {remote:?}");
        assert_eq!(r.owner, owner, "owner for {remote:?}");
        assert_eq!(r.repo, repo, "repo for {remote:?}");
    }

    #[test]
    fn parses_https_and_ssh_remotes() {
        expect("https://github.com/acme/widgets.git", "github", "acme", "widgets");
        expect("https://github.com/acme/widgets", "github", "acme", "widgets");
        expect("git@github.com:acme/widgets.git", "github", "acme", "widgets");
        expect("ssh://git@github.com/acme/widgets.git", "github", "acme", "widgets");
        expect("https://gitlab.com/group/project.git", "gitlab", "group", "project");
        expect("git@bitbucket.org:team/site.git", "bitbucket", "team", "site");
    }

    #[test]
    fn ignores_case_and_trailing_path() {
        expect("https://GitHub.com/Acme/Widgets.git", "github", "Acme", "Widgets");
        expect("https://github.com/acme/team/widgets.git", "github", "acme", "team");
    }

    #[test]
    fn rejects_lookalike_and_unsupported_hosts() {
        assert!(parse_remote("https://github.com.evil.test/acme/widgets.git").is_none());
        assert!(parse_remote("https://notgithub.com/acme/widgets.git").is_none());
        assert!(parse_remote("https://example.com/acme/widgets.git").is_none());
        assert!(parse_remote("").is_none());
    }

    #[test]
    fn rejects_malformed_remotes() {
        assert!(parse_remote("not-a-remote").is_none());
        assert!(parse_remote("https://github.com/").is_none());
        assert!(parse_remote("https://github.com/acme/").is_none());
    }

    #[test]
    fn encodes_repo_paths_for_provider_apis() {
        let r = RemoteRef { provider: "github".into(), owner: "acme".into(), repo: "widgets".into() };
        assert_eq!(fetch_repo_path(&r), "acme/widgets");
        let odd = RemoteRef { provider: "gitlab".into(), owner: "gr oup".into(), repo: "a/b".into() };
        assert_eq!(fetch_repo_path(&odd), "gr%20oup/a%2Fb");
    }
}
