use rusqlite::{Connection, Result};
use std::fs;
use std::path::PathBuf;
use std::sync::Mutex;

pub struct DbState(pub Mutex<Connection>);

/// Initializes the local embedded database for offline caching,
/// multi-account state, and workspace management.
pub fn init_db(app_data_dir: PathBuf) -> Result<Connection, String> {
    if !app_data_dir.exists() {
        fs::create_dir_all(&app_data_dir).map_err(|e| e.to_string())?;
    }

    let db_path = app_data_dir.join("platform_state.db");
    let conn = Connection::open(&db_path).map_err(|e| e.to_string())?;

    // Create Workspaces Table
    conn.execute(
        "CREATE TABLE IF NOT EXISTS workspaces (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )",
        [],
    ).map_err(|e| e.to_string())?;

    // Create Accounts Table (Tokens stored securely in OS Keychain)
    conn.execute(
        "CREATE TABLE IF NOT EXISTS accounts (
            id TEXT PRIMARY KEY,
            provider TEXT NOT NULL,
            username TEXT NOT NULL,
            display_name TEXT,
            avatar_url TEXT,
            authenticated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(provider, username)
        )",
        [],
    ).map_err(|e| e.to_string())?;

    // Create Repositories Cache Table
    conn.execute(
        "CREATE TABLE IF NOT EXISTS repositories (
            id TEXT PRIMARY KEY,
            account_id TEXT,
            workspace_id TEXT,
            name TEXT NOT NULL,
            full_name TEXT NOT NULL,
            owner TEXT NOT NULL,
            clone_url TEXT NOT NULL,
            html_url TEXT NOT NULL,
            default_branch TEXT NOT NULL,
            is_private BOOLEAN NOT NULL CHECK (is_private IN (0, 1)),
            local_path TEXT,
            last_synced_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(account_id) REFERENCES accounts(id),
            FOREIGN KEY(workspace_id) REFERENCES workspaces(id)
        )",
        [],
    ).map_err(|e| e.to_string())?;

    // Create Activity Log Table for audit readiness
    conn.execute(
        "CREATE TABLE IF NOT EXISTS activity_log (
            id TEXT PRIMARY KEY,
            event_type TEXT NOT NULL,
            repository_id TEXT,
            details TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )",
        [],
    ).map_err(|e| e.to_string())?;

    Ok(conn)
}
