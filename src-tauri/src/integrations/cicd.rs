use serde::{Deserialize, Serialize};
use url::Url;
use reqwest::header::{HeaderMap, HeaderValue, AUTHORIZATION, USER_AGENT};

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct PipelineStatus {
    pub id: String,
    pub name: String,
    pub status: String,
    pub url: String,
    pub duration_seconds: Option<u64>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct DeploymentStatus {
    pub environment: String,
    pub url: String,
    pub status: String,
}

/// A single GitHub Actions workflow run, normalized for the frontend.
#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct WorkflowRun {
    pub id: String,
    pub name: String,
    pub head_branch: String,
    pub event: String,
    pub status: String,
    pub conclusion: Option<String>,
    pub created_at: String,
    pub url: String,
}

#[derive(Deserialize)]
struct GithubRunsResponse {
    #[serde(default)]
    workflow_runs: Vec<GithubRun>,
}

#[derive(Deserialize)]
struct GithubRun {
    id: i64,
    name: String,
    head_branch: String,
    event: String,
    status: String,
    conclusion: Option<String>,
    created_at: String,
    html_url: String,
}

/// Extract `(owner, repo)` from a GitHub remote, in URL or SCP-like form.
/// Returns `None` when the remote is not a GitHub remote.
///
/// The host is compared after parsing rather than by substring, so a remote such
/// as `https://notgithub.com.evil/acme/app` does not match on its `github.com` text.
pub fn parse_github_remote(remote: &str) -> Option<(String, String)> {
    let r = remote.trim();
    if r.is_empty() { return None; }

    // Standard URL form: https://github.com/owner/repo[.git], ssh://git@github.com/owner/repo
    if let Ok(u) = Url::parse(r) {
        if u.host_str() != Some("github.com") { return None; }
        return split_owner_repo(u.path());
    }

    // SCP-like form: git@github.com:owner/repo.git (not parseable as a URL)
    let (authority, path) = r.split_once(':')?;
    if !authority.rsplit('@').next().is_some_and(|h| h.eq_ignore_ascii_case("github.com")) {
        return None;
    }
    split_owner_repo(path)
}

fn split_owner_repo(path: &str) -> Option<(String, String)> {
    let mut parts = path.trim_start_matches('/').split('/');
    let owner = parts.next().unwrap_or_default().trim();
    let repo = parts.next().unwrap_or_default().trim().trim_end_matches(".git");
    if owner.is_empty() || repo.is_empty() { return None; }
    Some((owner.to_string(), repo.to_string()))
}

/// Fetch the most recent GitHub Actions runs for a repository.
/// `token` is optional — public repositories can be read unauthenticated.
pub async fn fetch_github_runs(
    owner: &str,
    repo: &str,
    branch: &str,
    token: Option<&str>
) -> Result<Vec<WorkflowRun>, String> {
    let mut url = format!("https://api.github.com/repos/{}/{}/actions/runs", owner, repo);
    let mut query = vec!["per_page=5".to_string()];
    let branch = branch.trim();
    if !branch.is_empty() { query.push(format!("branch={}", urlencode(branch))); }
    url.push('?'); url.push_str(&query.join("&"));

    let client = reqwest::Client::new();
    let mut headers = HeaderMap::new();
    headers.insert(USER_AGENT, HeaderValue::from_static("GitPushStudio"));
    if let Some(t) = token {
        let t = t.trim();
        if !t.is_empty() {
            let value = if t.starts_with("Bearer ") { t.to_string() } else { format!("Bearer {}", t) };
            headers.insert(AUTHORIZATION, HeaderValue::from_str(&value).map_err(|e| e.to_string())?);
        }
    }

    let res = client.get(&url)
        .headers(headers)
        .send()
        .await
        .map_err(|e| super::transport_error("GitHub API request failed", &e))?;

    if !res.status().is_success() {
        return Err(match res.status().as_u16() {
            401 | 403 => "GitHub API rejected the credentials. Add or update a token in Settings.".to_string(),
            404 => "Repository not found, or the token cannot see it.".to_string(),
            code => format!("GitHub API error: {}", code),
        });
    }

    let body: GithubRunsResponse = res.json().await.map_err(|e| e.to_string())?;

    Ok(body.workflow_runs.into_iter().map(|r| WorkflowRun {
        id: r.id.to_string(),
        name: r.name,
        head_branch: r.head_branch,
        event: r.event,
        status: r.status,
        conclusion: r.conclusion,
        created_at: r.created_at,
        url: r.html_url,
    }).collect())
}

/// Percent-encode the characters Git branch names commonly use but URLs must escape.
fn urlencode(s: &str) -> String {
    let mut out = String::with_capacity(s.len());
    for b in s.bytes() {
        match b {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => out.push(b as char),
            _ => out.push_str(&format!("%{:02X}", b)),
        }
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_https_and_ssh_remotes() {
        assert_eq!(parse_github_remote("https://github.com/TrendLoomStudio/Git-Push.git"),
            Some(("TrendLoomStudio".into(), "Git-Push".into())));
        assert_eq!(parse_github_remote("https://github.com/acme/app"),
            Some(("acme".into(), "app".into())));
        assert_eq!(parse_github_remote("git@github.com:TrendLoomStudio/Git-Push.git"),
            Some(("TrendLoomStudio".into(), "Git-Push".into())));
        assert_eq!(parse_github_remote("ssh://git@github.com/TrendLoomStudio/Git-Push.git"),
            Some(("TrendLoomStudio".into(), "Git-Push".into())));
        assert_eq!(parse_github_remote("https://user@github.com/acme/app.git"),
            Some(("acme".into(), "app".into())));
        assert_eq!(parse_github_remote("  git@github.com:acme/app.git  "),
            Some(("acme".into(), "app".into())));
    }

    #[test]
    fn rejects_non_github_remotes() {
        assert_eq!(parse_github_remote("https://gitlab.com/acme/app"), None);
        assert_eq!(parse_github_remote(""), None);
        assert_eq!(parse_github_remote("https://github.com/"), None);
    }

    #[test]
    fn rejects_lookalike_hosts() {
        // Substring matching on "github.com" would wrongly accept these.
        assert_eq!(parse_github_remote("https://notgithub.com.evil/acme/app"), None);
        assert_eq!(parse_github_remote("https://github.com.evil.acme/app"), None);
        assert_eq!(parse_github_remote("git@github.com.evil:acme/app"), None);
        assert_eq!(parse_github_remote("https://evil.com/github.com/acme/app"), None);
        assert_eq!(parse_github_remote("https://github.com@evil.com/acme/app"), None);
    }

    #[test]
    fn encodes_branch_names() {
        assert_eq!(urlencode("feature/new-ui"), "feature%2Fnew-ui");
        assert_eq!(urlencode("feature/nested/deep/name"), "feature%2Fnested%2Fdeep%2Fname");
        assert_eq!(urlencode("main"), "main");
        assert_eq!(urlencode("release_1.0~rc"), "release_1.0~rc");
        assert_eq!(urlencode("fix bug"), "fix%20bug");
    }
}
