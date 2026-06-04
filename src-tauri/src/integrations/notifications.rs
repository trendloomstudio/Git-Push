use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Emitter};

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

// Future: Notification Provider Trait
// pub trait NotificationProvider {
//     fn id(&self) -> &str;
//     async fn send(&self, event: IntegrationEvent) -> Result<(), String>;
// }
