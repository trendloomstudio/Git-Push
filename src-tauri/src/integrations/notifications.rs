use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Emitter};
use url::Url;
use reqwest::header::{HeaderMap, HeaderValue, CONTENT_TYPE, USER_AGENT};

/// Hosts a webhook URL is allowed to point at, so the command cannot be
/// turned into an arbitrary outbound request by a crafted link.
const WEBHOOK_HOSTS: &[&str] = &["hooks.slack.com", "discord.com", "discordapp.com", "canary.discord.com", "ptb.discord.com"];

#[derive(Debug, Serialize, Deserialize, Clone)]
pub enum IntegrationEvent {
    PushSuccess { repo: String, branch: String },
    PushFailure { repo: String, error: String },
    AuthIssue { provider: String, message: String },
    DeploymentTriggered { repo: String, platform: String },
}

pub fn dispatch_event(app: &AppHandle, event: IntegrationEvent) {
    // Emit to frontend
    let _ = app.emit("integration-event", &event);
    
    // Future: Trigger Slack/Discord webhooks
    match event {
        IntegrationEvent::PushSuccess { .. } => {
            // trigger_webhooks("success", event);
        },
        IntegrationEvent::PushFailure { .. } => {
            // trigger_webhooks("failure", event);
        },
        _ => {}
    }
}

/// Parse and allowlist a webhook URL, returning the normalized `Url` to send to.
///
/// The URL is validated by parsing it and the *parsed* value is what gets used, so
/// the allowlist check and the request can never disagree about the target host.
fn validate_webhook_url(raw: &str) -> Result<Url, String> {
    let parsed = Url::parse(raw.trim())
        .map_err(|_| "Webhook URL is not a valid URL".to_string())?;

    if parsed.scheme() != "https" {
        return Err("Webhook URL must use HTTPS".to_string());
    }

    // `host_str` excludes any userinfo and port, so `https://hooks.slack.com@evil.com`
    // and `https://hooks.slack.com.evil.com` both resolve to the real host here.
    let host = parsed.host_str()
        .ok_or("Webhook URL has no host".to_string())?
        .to_lowercase();

    if !WEBHOOK_HOSTS.contains(&host.as_str()) {
        return Err(format!("Unsupported webhook host: {}", host));
    }

    Ok(parsed)
}

/// Describe a transport failure without echoing the request URL, which for a
/// webhook contains the secret path. `reqwest::Error`'s `Display` appends the
/// URL, so it must never be surfaced to the console or to exported logs.
use super::transport_error;

/// POST a test message to a Slack or Discord incoming webhook.
/// `kind` selects the payload shape: `slack` uses `text`, `discord` uses `content`.
pub async fn send_test_webhook(kind: &str, url: &str, message: &str) -> Result<(), String> {
    let target = validate_webhook_url(url)?;
    let body = match kind {
        "slack" => serde_json::json!({ "text": message }),
        "discord" => serde_json::json!({ "content": message }),
        other => return Err(format!("Unknown webhook kind: {}", other)),
    };

    let client = reqwest::Client::new();
    let mut headers = HeaderMap::new();
    headers.insert(USER_AGENT, HeaderValue::from_static("GitPushStudio"));
    headers.insert(CONTENT_TYPE, HeaderValue::from_static("application/json"));

    let res = client.post(target)
        .headers(headers)
        .json(&body)
        .send()
        .await
        .map_err(|e| transport_error("Webhook request failed", &e))?;

    if !res.status().is_success() {
        return Err(format!("{} rejected the webhook: HTTP {}", kind, res.status()));
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn accepted(raw: &str) -> bool {
        validate_webhook_url(raw).is_ok()
    }

    #[test]
    fn accepts_known_webhook_hosts() {
        assert!(accepted("https://hooks.slack.com/services/T00/B00/SECRET"));
        assert!(accepted("https://discord.com/api/webhooks/1/token"));
        assert!(accepted("https://discordapp.com/api/webhooks/1/token"));
        assert!(accepted("  https://canary.discord.com/api/webhooks/1/token  "));
    }

    #[test]
    fn rejects_other_hosts_and_schemes() {
        assert!(!accepted("https://evil.com/"));
        assert!(!accepted("http://hooks.slack.com/"));
        assert!(!accepted("https://hooks.slack.com.evil.com/"));
        assert!(!accepted("javascript:alert(1)"));
        assert!(!accepted("file:///etc/passwd"));
        assert!(!accepted(""));
    }

    #[test]
    fn rejects_userinfo_hosts() {
        // The secret-looking prefix here is userinfo, not the real host.
        assert!(!accepted("https://hooks.slack.com@evil.com/services/T/B/S"));
        assert!(!accepted("https://hooks.slack.com%2F@evil.com/"));
    }

    #[test]
    fn parsed_url_matches_allowlisted_host() {
        let u = validate_webhook_url("https://hooks.slack.com/services/T/B/S").unwrap();
        assert_eq!(u.host_str(), Some("hooks.slack.com"));
        assert_eq!(u.scheme(), "https");
    }
}

// Future: Notification Provider Trait
// pub trait NotificationProvider {
//     fn id(&self) -> &str;
//     async fn send(&self, event: IntegrationEvent) -> Result<(), String>;
// }
