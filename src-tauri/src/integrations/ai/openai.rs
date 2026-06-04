// OpenAI integration stub - full implementation in v2.0
use super::{AiContext, CommitSuggestion};

pub struct OpenAiProvider {
    pub api_key: String,
    pub model: String,
}

impl OpenAiProvider {
    pub fn generate_commit_message(&self, context: &AiContext) -> Result<CommitSuggestion, String> {
        let _ = context;
        Err("AI commit generation requires v2.0. Configure your OpenAI API key in Settings.".to_string())
    }
}
