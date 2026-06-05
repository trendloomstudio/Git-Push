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

    // Enable foreign keys
    conn.execute("PRAGMA foreign_keys = ON", []).map_err(|e| e.to_string())?;

    // Create Users Table (Primary Identity Layer)
    conn.execute(
        "CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            display_name TEXT,
            avatar_url TEXT,
            is_verified BOOLEAN DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            last_login_at DATETIME
        )",
        [],
    ).map_err(|e| e.to_string())?;

    // Create Workspaces Table
    conn.execute(
        "CREATE TABLE IF NOT EXISTS workspaces (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            name TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
        )",
        [],
    ).map_err(|e| e.to_string())?;

    // Create Accounts Table (Connected Git Providers)
    conn.execute(
        "CREATE TABLE IF NOT EXISTS accounts (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            provider TEXT NOT NULL,
            username TEXT NOT NULL,
            display_name TEXT,
            avatar_url TEXT,
            authenticated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(provider, username),
            FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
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
            description TEXT,
            clone_url TEXT NOT NULL,
            html_url TEXT NOT NULL,
            ssh_url TEXT NOT NULL,
            default_branch TEXT NOT NULL,
            is_private BOOLEAN DEFAULT 0 CHECK (is_private IN (0, 1)),
            visibility TEXT NOT NULL,
            size INTEGER NOT NULL,
            language TEXT,
            organization TEXT,
            permissions TEXT,
            is_favorite BOOLEAN DEFAULT 0,
            repo_group TEXT,
            local_path TEXT,
            last_updated_at TEXT,
            last_synced_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(account_id) REFERENCES accounts(id) ON DELETE CASCADE,
            FOREIGN KEY(workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE
        )",
        [],
    ).map_err(|e| e.to_string())?;

    // Migrations / Schema Updates
    migrate_schema(&conn)?;

    // Create Activity Log Table for audit readiness
    conn.execute(
        "CREATE TABLE IF NOT EXISTS activity_log (
            id TEXT PRIMARY KEY,
            user_id TEXT,
            event_type TEXT NOT NULL,
            repository_id TEXT,
            details TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE SET NULL
        )",
        [],
    ).map_err(|e| e.to_string())?;

    Ok(conn)
}

fn migrate_schema(conn: &Connection) -> Result<(), String> {
    // Check if repositories table has description column (from previous task)
    let column_exists = {
        let mut stmt = conn.prepare("PRAGMA table_info(repositories)").map_err(|e| e.to_string())?;
        let mut rows = stmt.query([]).map_err(|e| e.to_string())?;
        let mut found = false;
        while let Some(row) = rows.next().map_err(|e| e.to_string())? {
            let name: String = row.get(1).map_err(|e| e.to_string())?;
            if name == "description" {
                found = true;
                break;
            }
        }
        found
    };

    if !column_exists {
        conn.execute("ALTER TABLE repositories ADD COLUMN description TEXT", []).map_err(|e| e.to_string())?;
    }

    // New Migration: Add user_id to accounts if not exists
    let accounts_user_id_exists = {
        let mut stmt = conn.prepare("PRAGMA table_info(accounts)").map_err(|e| e.to_string())?;
        let mut rows = stmt.query([]).map_err(|e| e.to_string())?;
        let mut found = false;
        while let Some(row) = rows.next().map_err(|e| e.to_string())? {
            let name: String = row.get(1).map_err(|e| e.to_string())?;
            if name == "user_id" {
                found = true;
                break;
            }
        }
        found
    };

    if !accounts_user_id_exists {
        // SQLite doesn't support adding NOT NULL columns without default values to existing tables easily
        // But for this project, we can just add it and allow nulls for legacy data or handle it.
        conn.execute("ALTER TABLE accounts ADD COLUMN user_id TEXT REFERENCES users(id)", []).map_err(|e| e.to_string())?;
    }

    // New Migration: Add user_id to workspaces if not exists
    let workspaces_user_id_exists = {
        let mut stmt = conn.prepare("PRAGMA table_info(workspaces)").map_err(|e| e.to_string())?;
        let mut rows = stmt.query([]).map_err(|e| e.to_string())?;
        let mut found = false;
        while let Some(row) = rows.next().map_err(|e| e.to_string())? {
            let name: String = row.get(1).map_err(|e| e.to_string())?;
            if name == "user_id" {
                found = true;
                break;
            }
        }
        found
    };

    if !workspaces_user_id_exists {
        conn.execute("ALTER TABLE workspaces ADD COLUMN user_id TEXT REFERENCES users(id)", []).map_err(|e| e.to_string())?;
    }

    Ok(())
}
