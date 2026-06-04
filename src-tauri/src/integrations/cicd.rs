use serde::{Deserialize, Serialize};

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
