pub mod openai;

use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct AiContext {
    pub diff: String,
    pub recent_commits: Vec<String>,
    pub branch_name: String,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct CommitSuggestion {
    pub title: String,
    pub description: String,
    pub format: String,
}
