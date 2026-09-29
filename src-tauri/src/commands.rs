use std::path::Path;
use std::process::Command;
use serde::{Deserialize, Serialize};
use tauri::Emitter;
use crate::integrations::git::{github::GithubProvider, gitlab::GitlabProvider, bitbucket::BitbucketProvider, GitProvider};
use crate::integrations::UserProfile;
use crate::db::DbState;
use rusqlite::params;

#[derive(Serialize, Deserialize, Clone)]
pub struct AppUser {
    pub id: String,
    pub email: String,
    pub display_name: Option<String>,
    pub avatar_url: Option<String>,
}

pub struct CurrentSession(pub Mutex<Option<String>>); // Stores current user_id

// ─── Types ─────────────────────────────────────────────────────────────────

#[derive(Serialize, Deserialize)]
pub struct GitResult {
    pub success: bool,
    pub stdout: String,
    pub step: String,
}

#[derive(Serialize, Deserialize, Clone)]
pub struct BranchInfo {
    pub name: String,
    pub current: bool,
    pub remote: bool,
}

#[derive(Serialize, Deserialize, Clone)]
pub struct RepoStatus {
    pub branch: String,
    /// Upstream tracking ref ("origin/main"), empty when the branch has no upstream.
    pub upstream: String,
    /// Local commits not present on the (last-fetched) upstream.
    pub ahead: u32,
    /// Upstream commits not present locally (last-fetched).
    pub behind: u32,
    pub staged: u32,
    pub unstaged: u32,
    pub untracked: u32,
    /// True when the working tree has no staged, unstaged or untracked files.
    pub clean: bool,
    /// Working-tree changes exist (staged + unstaged + untracked).
    pub has_local_changes: bool,
    /// Local commits exist that have not been pushed.
    pub has_unpushed: bool,
    /// Remote commits exist that have not been pulled.
    pub has_unpulled: bool,
    /// Only true when a tracking branch exists, the tree is clean, and there is
    /// nothing to push or pull. This is the single source of truth for "in sync".
    pub in_sync: bool,
    /// Human-readable, unambiguous statement of the current state.
    pub summary: String,
}

#[derive(Serialize, Deserialize, Clone)]
pub struct RepoInfo {
    pub path: String,
    pub name: String,
    pub branch: String,
    pub remote: String,
}

#[derive(Serialize, Deserialize, Clone)]
pub struct FileChange {
    pub path: String,
    pub status: String,
    pub staged: bool,
}

#[derive(Serialize, Deserialize, Clone)]
pub struct CommitInfo {
    pub hash: String,
    pub short_hash: String,
    pub author: String,
    pub date: String,
    pub message: String,
    pub parents: Vec<String>,
}

#[derive(Serialize, Deserialize, Clone)]
pub struct StashEntry {
    pub index: String,
    pub message: String,
}

#[derive(Serialize, Deserialize, Clone)]
pub struct TagInfo {
    pub name: String,
    pub commit: String,
}

#[derive(Serialize, Deserialize, Clone)]
pub struct SubmoduleInfo {
    pub name: String,
    pub path: String,
    pub status: String,
}

#[derive(Serialize, Deserialize, Clone)]
pub struct HookInfo {
    pub name: String,
    pub exists: bool,
    pub content: String,
}

// ─── Internal helpers ──────────────────────────────────────────────────────

fn run_git(args: &[&str], cwd: &str) -> Result<String, String> {
    let output = Command::new("git")
        .args(args)
        .current_dir(cwd)
        .output()
        .map_err(|e| format!("Failed to run git: {}", e))?;
    let stdout = String::from_utf8_lossy(&output.stdout).to_string();
    let stderr = String::from_utf8_lossy(&output.stderr).to_string();
    if output.status.success() {
        Ok(if stdout.is_empty() { stderr } else { stdout })
    } else {
        Err(if stderr.is_empty() { stdout } else { stderr })
    }
}

fn check_git_repo(path: &str) -> Result<(), String> {
    if path.is_empty() { return Err("No folder selected".to_string()); }
    if !Path::new(path).exists() { return Err("Path does not exist".to_string()); }
    run_git(&["rev-parse", "--git-dir"], path)
        .map(|_| ())
        .map_err(|_| "Not a Git repository".to_string())
}

fn sanitize_message(msg: &str) -> Result<String, String> {
    let trimmed = msg.trim();
    if trimmed.is_empty() { return Err("Commit message cannot be empty".to_string()); }
    if trimmed.len() > 500 { return Err("Commit message too long (max 500 chars)".to_string()); }
    Ok(trimmed.to_string())
}

fn exec(args: &[&str], cwd: &str) -> (bool, String) {
    match run_git(args, cwd) {
        Ok(s) => (true, s),
        Err(e) => (false, e),
    }
}

fn emit(app: &tauri::AppHandle, step: &str, output: &str, success: bool) {
    let _ = app.emit("git-log", serde_json::json!({ "step": step, "output": output, "success": success }));
}

// ─── Repository ────────────────────────────────────────────────────────────

#[tauri::command]
pub fn validate_git_repo(path: String) -> Result<(), String> {
    check_git_repo(&path)
}

#[tauri::command]
pub fn get_project_dir() -> Result<String, String> {
    std::env::current_dir()
        .map(|p| p.to_string_lossy().to_string())
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub fn get_repo_info(path: String) -> Result<RepoInfo, String> {
    check_git_repo(&path)?;
    let name = Path::new(&path).file_name()
        .map(|n| n.to_string_lossy().to_string())
        .unwrap_or_else(|| path.clone());
    let branch = run_git(&["rev-parse", "--abbrev-ref", "HEAD"], &path)
        .map(|s| s.trim().to_string()).unwrap_or_else(|_| "unknown".to_string());
    let remote = run_git(&["remote", "get-url", "origin"], &path)
        .map(|s| s.trim().to_string()).unwrap_or_default();
    Ok(RepoInfo { path, name, branch, remote })
}

/// Compute the full working-tree + tracking state. Never treats a successful
/// `git pull`/`git push` as proof of synchronization; only the actual refs and
/// `git status --porcelain` are used.
fn compute_repo_status(path: &str) -> Result<RepoStatus, String> {
    check_git_repo(path)?;
    let branch = run_git(&["rev-parse", "--abbrev-ref", "HEAD"], path)
        .map(|s| s.trim().to_string()).unwrap_or_else(|_| "unknown".to_string());

    // Ahead/behind are only meaningful when an upstream tracking branch exists.
    let upstream = run_git(&["rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{u}"], path)
        .map(|s| s.trim().to_string())
        .unwrap_or_default();

    let (ahead, behind) = if upstream.is_empty() {
        (0u32, 0u32)
    } else {
        run_git(&["rev-list", "--left-right", "--count", "HEAD...@{u}"], path)
            .map(|s| {
                let p: Vec<&str> = s.trim().split_whitespace().collect();
                (p.first().and_then(|v| v.parse().ok()).unwrap_or(0),
                 p.get(1).and_then(|v| v.parse().ok()).unwrap_or(0))
            }).unwrap_or((0, 0))
    };

    let (mut staged, mut unstaged, mut untracked) = (0u32, 0u32, 0u32);
    if let Ok(out) = run_git(&["status", "--porcelain"], path) {
        for line in out.lines() {
            if line.len() < 2 { continue; }
            let x = line.chars().next().unwrap_or(' ');
            let y = line.chars().nth(1).unwrap_or(' ');
            if x == '?' && y == '?' { untracked += 1; continue; }
            if x != ' ' && x != '?' { staged += 1; }
            if y != ' ' && y != '?' { unstaged += 1; }
        }
    }

    let local_changes = staged + unstaged + untracked;
    let clean = local_changes == 0;
    let has_local_changes = local_changes > 0;
    let has_unpushed = ahead > 0;
    let has_unpulled = behind > 0;
    let in_sync = !upstream.is_empty() && clean && !has_unpushed && !has_unpulled;

    let summary = if upstream.is_empty() {
        if has_local_changes {
            format!("No upstream branch. {} uncommitted change(s) in the working tree.", local_changes)
        } else {
            "No upstream branch for this branch. Nothing is tracking the remote yet.".to_string()
        }
    } else if in_sync {
        "Working tree clean and in sync with the remote branch. Nothing to commit or push.".to_string()
    } else {
        let mut parts: Vec<String> = Vec::new();
        if has_local_changes {
            parts.push(format!(
                "{} uncommitted change(s) (staged {}, modified {}, untracked {}) — commit them before pushing",
                local_changes, staged, unstaged, untracked
            ));
        }
        if has_unpushed {
            parts.push(format!("{} local commit(s) not pushed", ahead));
        }
        if has_unpulled {
            parts.push(format!("{} remote commit(s) not pulled", behind));
        }
        parts.join(" · ")
    };

    Ok(RepoStatus {
        branch, upstream, ahead, behind, staged, unstaged, untracked,
        clean, has_local_changes, has_unpushed, has_unpulled, in_sync, summary,
    })
}

#[tauri::command]
pub fn get_repo_status(path: String) -> Result<RepoStatus, String> {
    compute_repo_status(&path)
}

/// Fetch the remote first, then compute the status, so ahead/behind reflect the
/// real remote instead of the last-fetched refs. Fetch is best-effort: when it
/// fails (offline / no remote) the local state is still reported.
#[tauri::command]
pub fn sync_repo_status(path: String) -> Result<RepoStatus, String> {
    check_git_repo(&path)?;
    let _ = run_git(&["fetch", "--all", "--prune"], &path);
    compute_repo_status(&path)
}

// ─── Remote ────────────────────────────────────────────────────────────────

#[tauri::command]
pub fn get_git_remote(path: String) -> Result<String, String> {
    check_git_repo(&path)?;
    match run_git(&["remote", "get-url", "origin"], &path) {
        Ok(url) => Ok(url.trim().to_string()),
        Err(_) => Ok("".to_string()),
    }
}

#[tauri::command]
pub fn set_git_remote(path: String, url: String) -> Result<(), String> {
    check_git_repo(&path)?;
    let u = url.trim();
    if u.is_empty() { return Err("Remote URL cannot be empty".to_string()); }
    let has_origin = run_git(&["remote"], &path)
        .map(|out| out.lines().any(|l| l.trim() == "origin")).unwrap_or(false);
    if has_origin { run_git(&["remote", "set-url", "origin", u], &path)?; }
    else { run_git(&["remote", "add", "origin", u], &path)?; }
    Ok(())
}

fn get_token_for_url(db_state: &DbState, url: &str) -> Option<String> {
    let conn = db_state.0.lock().ok()?;
    let provider = if url.contains("github.com") {
        "github"
    } else if url.contains("gitlab.com") {
        "gitlab"
    } else if url.contains("bitbucket.org") {
        "bitbucket"
    } else {
        return None;
    };

    let mut stmt = conn.prepare("SELECT username FROM accounts WHERE provider = ?1").ok()?;
    let usernames: Vec<String> = stmt.query_map(params![provider], |row| row.get(0))
        .ok()?
        .filter_map(|r| r.ok())
        .collect();

    for username in usernames {
        if let Ok(token) = crate::integrations::auth::get_token(provider, &username) {
            return Some(token);
        }
    }
    None
}

#[tauri::command]
pub async fn verify_remote_access(
    db_state: tauri::State<'_, DbState>,
    path: String,
    url: String,
    token: Option<String>
) -> Result<(), String> {
    check_git_repo(&path)?;
    let u = url.trim();
    if u.is_empty() { return Err("Remote URL is empty".to_string()); }
    
    let resolved_token = match token {
        Some(ref t) if !t.trim().is_empty() => Some(t.clone()),
        _ => get_token_for_url(&db_state, u),
    };

    let test_url = if let Some(ref t) = resolved_token {
        let t = t.trim();
        if !t.is_empty() && u.starts_with("https://") {
            u.replacen("https://", &format!("https://{}:x-oauth-basic@", t), 1)
        } else { u.to_string() }
    } else { u.to_string() };
    run_git(&["ls-remote", &test_url, "HEAD"], &path).map(|_| ()).map_err(|e| {
        if e.contains("Authentication failed") || e.contains("could not read Username") { "Authentication failed. Check your credentials or token.".to_string() }
        else if e.contains("not found") { "Repository not found. Verify the remote URL.".to_string() }
        else if e.contains("Could not resolve host") { "Network error. Check your internet connection.".to_string() }
        else { format!("Access verification failed: {}", e.trim()) }
    })
}

// ─── Branches ──────────────────────────────────────────────────────────────

#[tauri::command]
pub fn list_branches(path: String) -> Result<Vec<BranchInfo>, String> {
    check_git_repo(&path)?;
    let current = run_git(&["rev-parse", "--abbrev-ref", "HEAD"], &path)
        .map(|s| s.trim().to_string()).unwrap_or_default();
    let local_out = run_git(&["branch", "--format=%(refname:short)"], &path).unwrap_or_default();
    let mut branches: Vec<BranchInfo> = local_out.lines()
        .filter(|l| !l.trim().is_empty())
        .map(|l| { let name = l.trim().to_string(); BranchInfo { current: name == current, remote: false, name } })
        .collect();
    if let Ok(remote_out) = run_git(&["branch", "-r", "--format=%(refname:short)"], &path) {
        for line in remote_out.lines() {
            let name = line.trim().replace("origin/", "");
            if name == "HEAD" || branches.iter().any(|b| b.name == name) { continue; }
            branches.push(BranchInfo { name, current: false, remote: true });
        }
    }
    Ok(branches)
}

#[tauri::command]
pub fn create_branch(path: String, name: String) -> Result<(), String> {
    check_git_repo(&path)?;
    let n = name.trim();
    if n.is_empty() { return Err("Branch name cannot be empty".to_string()); }
    run_git(&["checkout", "-b", n], &path).map(|_| ())
}

#[tauri::command]
pub fn switch_branch(path: String, name: String) -> Result<(), String> {
    check_git_repo(&path)?;
    run_git(&["checkout", name.trim()], &path).map(|_| ())
}

#[tauri::command]
pub fn rename_branch(path: String, old_name: String, new_name: String) -> Result<(), String> {
    check_git_repo(&path)?;
    let n = new_name.trim();
    if n.is_empty() { return Err("New branch name cannot be empty".to_string()); }
    run_git(&["branch", "-m", old_name.trim(), n], &path).map(|_| ())
}

#[tauri::command]
pub fn delete_branch(path: String, name: String, force: bool) -> Result<(), String> {
    check_git_repo(&path)?;
    let flag = if force { "-D" } else { "-d" };
    run_git(&["branch", flag, name.trim()], &path).map(|_| ())
}

#[tauri::command]
pub fn fetch_remote(path: String) -> Result<String, String> {
    check_git_repo(&path)?;
    run_git(&["fetch", "--all", "--prune"], &path)
}

#[tauri::command]
pub fn pull_branch(path: String) -> Result<String, String> {
    check_git_repo(&path)?;
    run_git(&["pull"], &path)
}

// ─── Files & Diff ──────────────────────────────────────────────────────────

#[tauri::command]
pub fn get_file_changes(path: String) -> Result<Vec<FileChange>, String> {
    check_git_repo(&path)?;
    let out = run_git(&["status", "--porcelain"], &path)?;
    let changes = out.lines()
        .filter(|l| l.len() >= 3)
        .map(|line| {
            let x = line.chars().next().unwrap_or(' ');
            let y = line.chars().nth(1).unwrap_or(' ');
            let file_path = line[3..].to_string();
            let status = match (x, y) {
                ('?', '?') => "untracked",
                ('A', _) | (_, 'A') => "added",
                ('M', _) | (_, 'M') => "modified",
                ('D', _) | (_, 'D') => "deleted",
                ('R', _) | (_, 'R') => "renamed",
                _ => "unknown",
            }.to_string();
            let staged = x != ' ' && x != '?';
            FileChange { path: file_path, status, staged }
        })
        .collect();
    Ok(changes)
}

#[tauri::command]
pub fn get_file_diff(path: String, file_path: String) -> Result<String, String> {
    check_git_repo(&path)?;
    // Try staged diff first, then working tree
    let staged = run_git(&["diff", "--cached", "--", &file_path], &path).unwrap_or_default();
    let unstaged = run_git(&["diff", "HEAD", "--", &file_path], &path).unwrap_or_default();
    if !staged.is_empty() { Ok(staged) } else { Ok(unstaged) }
}

// ─── Commit History ────────────────────────────────────────────────────────

#[tauri::command]
pub fn get_commit_history(path: String, limit: Option<u32>) -> Result<Vec<CommitInfo>, String> {
    check_git_repo(&path)?;
    let lim = limit.unwrap_or(50).to_string();
    let fmt = "--pretty=format:%H%x1f%h%x1f%an%x1f%ar%x1f%s%x1f%P";
    let out = run_git(&["log", &format!("-{}", lim), fmt], &path)?;
    Ok(out.lines().filter_map(|line| {
        let p: Vec<&str> = line.split('\x1f').collect();
        if p.len() == 6 {
            let parents = p[5].split_whitespace().map(|s| s.to_string()).collect();
            Some(CommitInfo { hash: p[0].into(), short_hash: p[1].into(), author: p[2].into(), date: p[3].into(), message: p[4].into(), parents })
        } else { None }
    }).collect())
}

#[tauri::command]
pub fn search_commits(path: String, query: String) -> Result<Vec<CommitInfo>, String> {
    check_git_repo(&path)?;
    let fmt = "--pretty=format:%H%x1f%h%x1f%an%x1f%ar%x1f%s%x1f%P";
    let out = run_git(&["log", "--grep", &query, "-i", "--all", fmt], &path)?;
    Ok(out.lines().filter_map(|line| {
        let p: Vec<&str> = line.split('\x1f').collect();
        if p.len() == 6 {
            let parents = p[5].split_whitespace().map(|s| s.to_string()).collect();
            Some(CommitInfo { hash: p[0].into(), short_hash: p[1].into(), author: p[2].into(), date: p[3].into(), message: p[4].into(), parents })
        } else { None }
    }).collect())
}

// ─── Undo & Stash ──────────────────────────────────────────────────────────

#[tauri::command]
pub fn undo_last_commit(path: String, keep_changes: bool) -> Result<String, String> {
    check_git_repo(&path)?;
    let flag = if keep_changes { "--soft" } else { "--hard" };
    run_git(&["reset", flag, "HEAD~1"], &path)
}

#[tauri::command]
pub fn list_stashes(path: String) -> Result<Vec<StashEntry>, String> {
    check_git_repo(&path)?;
    let out = run_git(&["stash", "list"], &path).unwrap_or_default();
    Ok(out.lines().filter_map(|line| {
        line.find(':').map(|pos| StashEntry {
            index: line[..pos].to_string(),
            message: line[pos + 2..].trim().to_string(),
        })
    }).collect())
}

#[tauri::command]
pub fn create_stash(path: String, message: Option<String>) -> Result<String, String> {
    check_git_repo(&path)?;
    if let Some(msg) = message {
        run_git(&["stash", "push", "-m", &msg], &path)
    } else {
        run_git(&["stash", "push"], &path)
    }
}

#[tauri::command]
pub fn apply_stash(path: String, index: String) -> Result<String, String> {
    check_git_repo(&path)?;
    run_git(&["stash", "apply", &index], &path)
}

#[tauri::command]
pub fn drop_stash(path: String, index: String) -> Result<String, String> {
    check_git_repo(&path)?;
    run_git(&["stash", "drop", &index], &path)
}

#[tauri::command]
pub fn pop_stash(path: String) -> Result<String, String> {
    check_git_repo(&path)?;
    run_git(&["stash", "pop"], &path)
}

// ─── Tags ──────────────────────────────────────────────────────────────────

#[tauri::command]
pub fn list_tags(path: String) -> Result<Vec<TagInfo>, String> {
    check_git_repo(&path)?;
    let out = run_git(&["tag", "-l", "--format=%(refname:short)%x1f%(objectname:short)"], &path)?;
    Ok(out.lines().filter_map(|line| {
        let p: Vec<&str> = line.split('\x1f').collect();
        if p.len() == 2 { Some(TagInfo { name: p[0].into(), commit: p[1].into() }) }
        else if !line.trim().is_empty() { Some(TagInfo { name: line.trim().into(), commit: String::new() }) }
        else { None }
    }).collect())
}

#[tauri::command]
pub fn create_tag(path: String, name: String, message: Option<String>) -> Result<String, String> {
    check_git_repo(&path)?;
    if let Some(msg) = message {
        run_git(&["tag", "-a", &name, "-m", &msg], &path)
    } else {
        run_git(&["tag", &name], &path)
    }
}

#[tauri::command]
pub fn delete_tag(path: String, name: String) -> Result<String, String> {
    check_git_repo(&path)?;
    run_git(&["tag", "-d", &name], &path)
}

#[tauri::command]
pub fn push_tag(path: String, name: String) -> Result<String, String> {
    check_git_repo(&path)?;
    run_git(&["push", "origin", &name], &path)
}

// ─── Submodules ────────────────────────────────────────────────────────────

#[tauri::command]
pub fn list_submodules(path: String) -> Result<Vec<SubmoduleInfo>, String> {
    check_git_repo(&path)?;
    let out = run_git(&["submodule", "status"], &path).unwrap_or_default();
    Ok(out.lines().filter_map(|line| {
        let parts: Vec<&str> = line.split_whitespace().collect();
        if parts.len() >= 2 {
            let status_char = line.chars().next().unwrap_or(' ');
            let status = match status_char {
                '-' => "not initialized",
                '+' => "out of date",
                'U' => "merge conflicts",
                _ => "up to date",
            }.to_string();
            Some(SubmoduleInfo { name: parts[1].to_string(), path: parts[1].to_string(), status })
        } else { None }
    }).collect())
}

#[tauri::command]
pub fn init_submodules(path: String) -> Result<String, String> {
    check_git_repo(&path)?;
    run_git(&["submodule", "init"], &path)
}

#[tauri::command]
pub fn update_submodules(path: String) -> Result<String, String> {
    check_git_repo(&path)?;
    run_git(&["submodule", "update", "--remote"], &path)
}

// ─── Git Hooks ─────────────────────────────────────────────────────────────

#[tauri::command]
pub fn list_hooks(path: String) -> Result<Vec<HookInfo>, String> {
    check_git_repo(&path)?;
    let hooks_dir = Path::new(&path).join(".git").join("hooks");
    let hook_names = ["pre-commit", "pre-push", "commit-msg", "post-commit", "post-merge"];
    Ok(hook_names.iter().map(|&name| {
        let hook_path = hooks_dir.join(name);
        let exists = hook_path.exists();
        let content = if exists {
            std::fs::read_to_string(&hook_path).unwrap_or_default()
        } else { String::new() };
        HookInfo { name: name.to_string(), exists, content }
    }).collect())
}

#[tauri::command]
pub fn save_hook(path: String, hook_name: String, content: String) -> Result<(), String> {
    check_git_repo(&path)?;
    use std::os::unix::fs::PermissionsExt;
    let hook_path = Path::new(&path).join(".git").join("hooks").join(&hook_name);
    std::fs::write(&hook_path, content).map_err(|e| e.to_string())?;
    // make executable
    let mut perms = std::fs::metadata(&hook_path).map_err(|e| e.to_string())?.permissions();
    perms.set_mode(0o755);
    std::fs::set_permissions(&hook_path, perms).map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn delete_hook(path: String, hook_name: String) -> Result<(), String> {
    check_git_repo(&path)?;
    let hook_path = Path::new(&path).join(".git").join("hooks").join(&hook_name);
    if hook_path.exists() {
        std::fs::remove_file(&hook_path).map_err(|e| e.to_string())?;
    }
    Ok(())
}

// ─── Editor Integration ────────────────────────────────────────────────────

#[tauri::command]
pub fn open_in_vscode(path: String) -> Result<(), String> {
    Command::new("code").arg(&path).spawn()
        .map_err(|e| format!("Failed to open VS Code: {}. Ensure 'code' is in PATH.", e))
        .map(|_| ())
}

#[tauri::command]
pub fn open_in_editor(path: String, editor: String) -> Result<(), String> {
    let cmd = match editor.as_str() {
        "vscode" | "code" => "code",
        "cursor" => "cursor",
        "windsurf" => "windsurf",
        "intellij" => "idea",
        _ => return Err(format!("Unknown editor: {}", editor)),
    };
    Command::new(cmd).arg(&path).spawn()
        .map_err(|e| format!("Failed to open {}: {}. Ensure it is installed and in PATH.", editor, e))
        .map(|_| ())
}

// ─── External Integrations ─────────────────────────────────────────────────

/// Secret names used for integration credentials kept in the Keychain.
const SECRET_SLACK: &str = "slack_webhook";
const SECRET_DISCORD: &str = "discord_webhook";
const SECRET_CI_TOKEN: &str = "github_ci_token";
const SECRET_NAMES: &[&str] = &[SECRET_SLACK, SECRET_DISCORD, SECRET_CI_TOKEN];

const TEST_MESSAGE: &str = "Test message from Git Push Studio";

fn ensure_secret_name(name: &str) -> Result<(), String> {
    if SECRET_NAMES.contains(&name) { Ok(()) }
    else { Err(format!("Unknown integration secret: {}", name)) }
}

#[tauri::command]
pub fn get_integration_secret(name: String) -> Result<String, String> {
    ensure_secret_name(&name)?;
    Ok(crate::integrations::auth::get_secret(&name).unwrap_or_default())
}

/// Report whether a secret exists, without disclosing its value. Lets the frontend
/// render a stored/unset indicator for credentials that must never be read back
/// into the webview (currently the GitHub CI token).
#[tauri::command]
pub fn has_integration_secret(name: String) -> Result<bool, String> {
    ensure_secret_name(&name)?;
    Ok(crate::integrations::auth::has_secret(&name))
}

#[tauri::command]
pub fn save_integration_secret(name: String, value: String) -> Result<(), String> {
    ensure_secret_name(&name)?;
    let trimmed = value.trim();
    if trimmed.is_empty() { crate::integrations::auth::delete_secret(&name) }
    else { crate::integrations::auth::save_secret(&name, trimmed) }
}

#[tauri::command]
pub fn delete_integration_secret(name: String) -> Result<(), String> {
    ensure_secret_name(&name)?;
    crate::integrations::auth::delete_secret(&name)
}

#[tauri::command]
pub async fn send_test_webhook(app: tauri::AppHandle, kind: String, url: String) -> Result<(), String> {
    let label = if kind == "discord" { "discord" } else { "slack" };

    match crate::integrations::notifications::send_test_webhook(label, &url, TEST_MESSAGE).await {
        Ok(()) => {
            emit(&app, label, "Test message sent", true);
            Ok(())
        },
        Err(e) => {
            emit(&app, label, &e, false);
            Err(e)
        }
    }
}

#[tauri::command]
pub async fn get_ci_runs(
    db_state: tauri::State<'_, DbState>,
    app: tauri::AppHandle,
    path: String,
    branch: String
) -> Result<Vec<crate::integrations::cicd::WorkflowRun>, String> {
    check_git_repo(&path)?;
    let remote = get_git_remote(path.clone())?;
    let (owner, repo) = crate::integrations::cicd::parse_github_remote(&remote)
        .ok_or("No GitHub remote detected".to_string())?;

    // Token precedence (intentional): the connected GitHub account's Keychain token
    // wins over a dedicated CI token stored in the Integrations view. Rationale: the
    // account token is the one already validated against the provider API and carries
    // the repo scopes the user granted when connecting, whereas the CI token is an
    // optional local override a user may not have set or may have left stale. The
    // override still applies when no GitHub account is connected, so public-repos-only
    // users and users who deliberately use a separate CI credential keep working.
    let stored_ci_token = crate::integrations::auth::get_secret(SECRET_CI_TOKEN);
    let token = get_token_for_url(&db_state, &remote).or(stored_ci_token);
    let token_ref = token.as_deref().map(str::trim).filter(|t| !t.is_empty());

    let runs = crate::integrations::cicd::fetch_github_runs(&owner, &repo, &branch, token_ref).await;
    match &runs {
        Ok(list) => emit(&app, "CI", &format!("{} workflow run(s) for {}/{}", list.len(), owner, repo), true),
        Err(e) => emit(&app, "CI", e, false),
    }
    runs
}

// ─── Export Logs ───────────────────────────────────────────────────────────

#[tauri::command]
pub fn export_logs(path: String, content: String) -> Result<(), String> {
    std::fs::write(&path, content).map_err(|e| e.to_string())
}

// ─── Deploy ────────────────────────────────────────────────────────────────

#[derive(Serialize, Deserialize)]
pub struct CommitResult {
    pub add_success: bool,
    pub add_output: String,
    pub commit_success: bool,
    pub commit_output: String,
    pub nothing_to_commit: bool,
    /// True only when a new commit was actually created.
    pub committed: bool,
}

#[derive(Serialize, Deserialize)]
pub struct PushResult {
    pub success: bool,
    pub output: String,
    /// True when there were no unpushed commits, so `git push` had nothing to do.
    pub nothing_to_push: bool,
    /// True when uncommitted working-tree changes were detected at push time.
    pub had_uncommitted: bool,
    /// Explicit, user-facing description of what happened.
    pub message: String,
}

/// Stage all changes and create a commit. Does NOT push.
#[tauri::command]
pub fn stage_and_commit(path: String, message: String) -> Result<CommitResult, String> {
    let msg = sanitize_message(&message)?;
    check_git_repo(&path)?;

    let (add_ok, add_out) = exec(&["add", "."], &path);
    if !add_ok {
        return Ok(CommitResult {
            add_success: false, add_output: add_out,
            commit_success: false, commit_output: String::new(),
            nothing_to_commit: false, committed: false,
        });
    }

    let (commit_ok, commit_out) = exec(&["commit", "-m", &msg], &path);
    let nothing = !commit_ok && (
        commit_out.contains("nothing to commit") ||
        commit_out.contains("nothing added to commit")
    );

    Ok(CommitResult {
        add_success: add_ok,
        add_output: add_out,
        commit_success: commit_ok || nothing,
        commit_output: commit_out,
        nothing_to_commit: nothing,
        committed: commit_ok,
    })
}

/// Push current branch to origin. Requires explicit user invocation.
///
/// `git push` only transfers commits — it can never push working-tree changes.
/// This inspects the real state first so a no-op push is never reported as a
/// successful sync, and uncommitted changes are surfaced separately.
#[tauri::command]
pub async fn push_only(
    db_state: tauri::State<'_, DbState>,
    app: tauri::AppHandle,
    path: String,
    token: Option<String>,
) -> Result<PushResult, String> {
    check_git_repo(&path)?;

    let status = compute_repo_status(&path)?;
    let branch = status.branch.clone();
    let had_uncommitted = status.has_local_changes;

    // Nothing to push: either there are no unpushed commits, or the only
    // outstanding work is uncommitted. Never report this as a successful sync.
    if !status.has_unpushed {
        let message = if had_uncommitted {
            let total = status.staged + status.unstaged + status.untracked;
            format!(
                "Nothing to push — no unpushed commits on {}.\n{} uncommitted change(s) are still in the working tree and were NOT pushed. Create a commit first, then push.",
                branch, total
            )
        } else if status.has_unpulled {
            format!(
                "Nothing to push — {} has no local commits ahead of {}.\nThe remote has {} commit(s) to pull first.",
                branch,
                if status.upstream.is_empty() { "the remote" } else { &status.upstream },
                status.behind
            )
        } else if status.upstream.is_empty() {
            format!("Nothing to push — branch {} has no upstream and no commits ahead of origin.", branch)
        } else {
            format!("Nothing to push — {} is already up to date with {}. Working tree clean.", branch, status.upstream)
        };
        emit(&app, "git push", &message, true);
        return Ok(PushResult {
            success: true, output: message.clone(),
            nothing_to_push: true, had_uncommitted, message,
        });
    }

    let remote_url = run_git(&["remote", "get-url", "origin"], &path)
        .map(|u| u.trim().to_string())
        .unwrap_or_default();

    let resolved_token = match token {
        Some(ref t) if !t.trim().is_empty() => Some(t.clone()),
        _ => get_token_for_url(&db_state, &remote_url),
    };

    let push_target = if let Some(ref t) = resolved_token {
        let t = t.trim();
        if !t.is_empty() && remote_url.starts_with("https://") {
            remote_url.replacen("https://", &format!("https://{}:x-oauth-basic@", t), 1)
        } else { "origin".to_string() }
    } else { "origin".to_string() };

    let (push_ok, push_out) = if push_target == "origin" {
        exec(&["push", "origin", &branch], &path)
    } else {
        exec(&["push", &push_target, &branch], &path)
    };

    emit(&app, "git push", &push_out, push_ok);

    let message = if push_ok {
        let mut m = format!(
            "Pushed {} commit(s) to {}.",
            status.ahead,
            if status.upstream.is_empty() { format!("origin/{}", branch) } else { status.upstream.clone() }
        );
        if had_uncommitted {
            m.push_str("\nNote: uncommitted working-tree changes are still present and were NOT pushed.");
        }
        m
    } else {
        push_out.clone()
    };

    Ok(PushResult {
        success: push_ok, output: push_out,
        nothing_to_push: false, had_uncommitted, message,
    })
}

#[tauri::command]
pub async fn git_push(
    db_state: tauri::State<'_, DbState>,
    app: tauri::AppHandle,
    path: String,
    message: String,
    token: Option<String>,
) -> Result<Vec<GitResult>, String> {
    let msg = sanitize_message(&message)?;
    check_git_repo(&path)?;

    // Explicitly report a repository that has nothing to commit or push instead
    // of running add/commit/push and reporting a "successful" no-op.
    let pre_status = compute_repo_status(&path)?;
    if !pre_status.has_local_changes && !pre_status.has_unpushed {
        let state_msg = if pre_status.has_unpulled {
            format!("Nothing to commit or push. {} is clean, but the remote has {} commit(s) to pull.", pre_status.branch, pre_status.behind)
        } else if pre_status.upstream.is_empty() {
            format!("Nothing to commit or push. Branch {} is clean and has no unpushed commits.", pre_status.branch)
        } else {
            format!("Nothing to commit or push — {} is clean and in sync with {}.", pre_status.branch, pre_status.upstream)
        };
        emit(&app, "git status", &state_msg, true);
        return Ok(vec![GitResult { success: true, stdout: state_msg, step: "git status".into() }]);
    }

    let remote_url = run_git(&["remote", "get-url", "origin"], &path)
        .map(|u| u.trim().to_string()).unwrap_or_default();

    let resolved_token = match token {
        Some(ref t) if !t.trim().is_empty() => Some(t.clone()),
        _ => get_token_for_url(&db_state, &remote_url),
    };

    let push_target = if let Some(ref t) = resolved_token {
        let t = t.trim();
        if !t.is_empty() && remote_url.starts_with("https://") {
            remote_url.replacen("https://", &format!("https://{}:x-oauth-basic@", t), 1)
        } else { "origin".to_string() }
    } else { "origin".to_string() };
    let branch = run_git(&["rev-parse", "--abbrev-ref", "HEAD"], &path)
        .map(|s| s.trim().to_string()).unwrap_or_else(|_| "main".to_string());

    let mut results = Vec::new();

    let (add_ok, add_out) = exec(&["add", "."], &path);
    emit(&app, "git add .", &add_out, add_ok);
    results.push(GitResult { success: add_ok, stdout: add_out, step: "git add .".into() });
    if !add_ok { return Ok(results); }

    let (commit_ok, commit_out) = exec(&["commit", "-m", &msg], &path);
    let nothing = !commit_ok && (commit_out.contains("nothing to commit") || commit_out.contains("nothing added to commit"));
    emit(&app, "git commit", &commit_out, commit_ok || nothing);
    results.push(GitResult { success: commit_ok || nothing, stdout: commit_out, step: "git commit".into() });
    if !commit_ok && !nothing { return Ok(results); }

    let push_out_str;
    let push_ok;
    if push_target == "origin" {
        let (ok, out) = exec(&["push", "origin", &branch], &path);
        push_ok = ok; push_out_str = out;
    } else {
        let (ok, out) = exec(&["push", &push_target, &branch], &path);
        push_ok = ok; push_out_str = out;
    }
    emit(&app, "git push", &push_out_str, push_ok);
    results.push(GitResult { success: push_ok, stdout: push_out_str, step: format!("git push origin {}", branch) });

    Ok(results)
}

#[tauri::command]
pub async fn authenticate_git_provider(provider: String, token: String) -> Result<UserProfile, String> {
    let prov: Box<dyn GitProvider> = match provider.to_lowercase().as_str() {
        "github" => Box::new(GithubProvider),
        "gitlab" => Box::new(GitlabProvider),
        "bitbucket" => Box::new(BitbucketProvider),
        _ => return Err(format!("Unsupported Git provider: {}", provider)),
    };
    prov.authenticate_pat(&token).await
}

#[derive(Serialize, Deserialize, Clone)]
pub struct CachedRepo {
    pub id: String,
    pub account_id: String,
    pub name: String,
    pub full_name: String,
    pub owner: String,
    pub description: Option<String>,
    pub html_url: String,
    pub clone_url: String,
    pub ssh_url: String,
    pub visibility: String,
    pub default_branch: String,
    pub size: i64,
    pub language: Option<String>,
    pub organization: Option<String>,
    pub permissions: Option<String>,
    pub is_favorite: bool,
    pub repo_group: Option<String>,
    pub last_updated_at: Option<String>,
    pub last_synced_at: Option<String>,
}

use std::sync::Mutex;
use bcrypt::{hash, verify, DEFAULT_COST};
use uuid::Uuid;

#[tauri::command]
pub async fn register_user(
    db_state: tauri::State<'_, DbState>,
    session: tauri::State<'_, CurrentSession>,
    email: String,
    password: String,
) -> Result<AppUser, String> {
    let email = email.trim().to_lowercase();
    let id = Uuid::new_v4().to_string();
    let password_hash = hash(password, DEFAULT_COST).map_err(|e| e.to_string())?;

    {
        let conn = db_state.0.lock().map_err(|e| e.to_string())?;
        conn.execute(
            "INSERT INTO users (id, email, password_hash) VALUES (?1, ?2, ?3)",
            params![id, email, password_hash],
        ).map_err(|e| e.to_string())?;

        // Check if there are legacy workspaces with NULL user_id
        let has_legacy_workspace: bool = conn.query_row(
            "SELECT EXISTS(SELECT 1 FROM workspaces WHERE user_id IS NULL)",
            [],
            |row| row.get(0)
        ).unwrap_or(false);

        if has_legacy_workspace {
            // Claim existing legacy workspaces and accounts for this user
            conn.execute(
                "UPDATE workspaces SET user_id = ?1 WHERE user_id IS NULL",
                params![id],
            ).map_err(|e| e.to_string())?;

            conn.execute(
                "UPDATE accounts SET user_id = ?1 WHERE user_id IS NULL",
                params![id],
            ).map_err(|e| e.to_string())?;

            let _ = conn.execute(
                "UPDATE activity_log SET user_id = ?1 WHERE user_id IS NULL",
                params![id],
            );
        } else {
            // Create initial workspace
            conn.execute(
                "INSERT INTO workspaces (id, user_id, name) VALUES (?1, ?2, ?3)",
                params![Uuid::new_v4().to_string(), id, "Default Workspace"],
            ).map_err(|e| e.to_string())?;
        }
    }

    let user = AppUser {
        id: id.clone(),
        email,
        display_name: None,
        avatar_url: None,
    };

    let mut session_id = session.0.lock().map_err(|e| e.to_string())?;
    *session_id = Some(id);

    Ok(user)
}

#[tauri::command]
pub async fn login_user(
    db_state: tauri::State<'_, DbState>,
    session: tauri::State<'_, CurrentSession>,
    email: String,
    password: String,
) -> Result<AppUser, String> {
    let email = email.trim().to_lowercase();
    let conn = db_state.0.lock().map_err(|e| e.to_string())?;
    let mut stmt = conn.prepare("SELECT id, email, password_hash, display_name, avatar_url FROM users WHERE email = ?1 COLLATE NOCASE")
        .map_err(|e| e.to_string())?;

    let (id, user_email, hash, display_name, avatar_url) = stmt.query_row(
        params![email],
        |row| Ok((
            row.get::<_, String>(0)?,
            row.get::<_, String>(1)?,
            row.get::<_, String>(2)?,
            row.get::<_, Option<String>>(3)?,
            row.get::<_, Option<String>>(4)?
        ))
    ).map_err(|_| "Invalid email or password".to_string())?;

    if !verify(password, &hash).map_err(|e| e.to_string())? {
        return Err("Invalid email or password".to_string());
    }

    let user = AppUser {
        id: id.clone(),
        email: user_email,
        display_name,
        avatar_url,
    };

    let mut session_id = session.0.lock().map_err(|e| e.to_string())?;
    *session_id = Some(id);

    Ok(user)
}

#[tauri::command]
pub async fn logout_user(
    session: tauri::State<'_, CurrentSession>,
) -> Result<(), String> {
    let mut session_id = session.0.lock().map_err(|e| e.to_string())?;
    *session_id = None;
    Ok(())
}

#[tauri::command]
pub async fn get_current_user(
    db_state: tauri::State<'_, DbState>,
    session: tauri::State<'_, CurrentSession>,
) -> Result<Option<AppUser>, String> {
    let mut session_id = session.0.lock().map_err(|e| e.to_string())?;
    if session_id.is_none() {
        let conn = db_state.0.lock().map_err(|e| e.to_string())?;
        let mut stmt = conn.prepare("SELECT id FROM users LIMIT 1").map_err(|e| e.to_string())?;
        let existing_id: Option<String> = stmt.query_row([], |row| row.get(0)).ok();
        drop(stmt);

        if let Some(uid) = existing_id {
            *session_id = Some(uid);
        } else {
            drop(conn);
            let email = "local@gitpushstudio.local".to_string();
            let id = Uuid::new_v4().to_string();
            let password_hash = hash("localpassword", DEFAULT_COST).map_err(|e| e.to_string())?;

            let conn = db_state.0.lock().map_err(|e| e.to_string())?;
            conn.execute(
                "INSERT INTO users (id, email, password_hash) VALUES (?1, ?2, ?3)",
                params![id, email, password_hash],
            ).map_err(|e| e.to_string())?;

            conn.execute(
                "INSERT INTO workspaces (id, user_id, name) VALUES (?1, ?2, ?3)",
                params![Uuid::new_v4().to_string(), id, "Default Workspace"],
            ).map_err(|e| e.to_string())?;

            let has_legacy_workspace: bool = conn.query_row(
                "SELECT EXISTS(SELECT 1 FROM workspaces WHERE user_id IS NULL)",
                [],
                |row| row.get(0)
            ).unwrap_or(false);

            if has_legacy_workspace {
                conn.execute(
                    "UPDATE workspaces SET user_id = ?1 WHERE user_id IS NULL",
                    params![id],
                ).map_err(|e| e.to_string())?;

                conn.execute(
                    "UPDATE accounts SET user_id = ?1 WHERE user_id IS NULL",
                    params![id],
                ).map_err(|e| e.to_string())?;
            }

            *session_id = Some(id);
        }
    }

    let user_id = match &*session_id {
        Some(id) => id,
        None => return Ok(None),
    };

    let conn = db_state.0.lock().map_err(|e| e.to_string())?;
    let mut stmt = conn.prepare("SELECT id, email, display_name, avatar_url FROM users WHERE id = ?1")
        .map_err(|e| e.to_string())?;

    let user = stmt.query_row(
        params![user_id],
        |row| Ok(AppUser {
            id: row.get(0)?,
            email: row.get(1)?,
            display_name: row.get(2)?,
            avatar_url: row.get(3)?,
        })
    ).map_err(|e| e.to_string())?;

    Ok(Some(user))
}

#[tauri::command]
pub async fn save_auth_account(
    db_state: tauri::State<'_, DbState>,
    session: tauri::State<'_, CurrentSession>,
    provider: String,
    token: String,
) -> Result<UserProfile, String> {
    let user_id = {
        let session_id = session.0.lock().map_err(|e| e.to_string())?;
        session_id.clone().ok_or("No active application session")?
    };

    let profile = authenticate_git_provider(provider.clone(), token.clone()).await?;

    crate::integrations::auth::save_token(&provider, &profile.username, &token)?;

    {
        let conn = db_state.0.lock().map_err(|e| e.to_string())?;
        
        // Find default workspace for this user
        let _workspace_id: String = conn.query_row(
            "SELECT id FROM workspaces WHERE user_id = ?1 LIMIT 1",
            params![user_id],
            |row| row.get(0)
        ).map_err(|_| "No workspace found for user".to_string())?;

        conn.execute(
            "INSERT INTO accounts (id, user_id, provider, username, display_name, avatar_url)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6)
             ON CONFLICT(provider, username) DO UPDATE SET
                user_id = excluded.user_id,
                display_name = excluded.display_name,
                avatar_url = excluded.avatar_url,
                authenticated_at = CURRENT_TIMESTAMP",
            params![
                profile.id,
                user_id,
                profile.provider,
                profile.username,
                profile.display_name,
                profile.avatar_url
            ],
        ).map_err(|e| e.to_string())?;
    }

    sync_repositories(db_state, profile.id.clone()).await?;

    Ok(profile)
}

#[tauri::command]
pub async fn sync_repositories(
    db_state: tauri::State<'_, DbState>,
    account_id: String,
) -> Result<(), String> {
    let (provider, username, workspace_id) = {
        let conn = db_state.0.lock().map_err(|e| e.to_string())?;
        let mut stmt = conn.prepare("SELECT provider, username, user_id FROM accounts WHERE id = ?1")
            .map_err(|e| e.to_string())?;
        
        let (provider, username, user_id): (String, String, Option<String>) = stmt.query_row(
            params![account_id],
            |row| Ok((row.get(0)?, row.get(1)?, row.get(2)?))
        ).map_err(|_| "Account not found in local cache".to_string())?;

        let workspace_id = if let Some(ref uid) = user_id {
            conn.query_row(
                "SELECT id FROM workspaces WHERE user_id = ?1 LIMIT 1",
                params![uid],
                |row| row.get::<_, String>(0)
            ).unwrap_or_else(|_| "default".to_string())
        } else {
            "default".to_string()
        };

        (provider, username, workspace_id)
    };

    let token = crate::integrations::auth::get_token(&provider, &username)?;

    let prov: Box<dyn GitProvider> = match provider.to_lowercase().as_str() {
        "github" => Box::new(GithubProvider),
        "gitlab" => Box::new(GitlabProvider),
        "bitbucket" => Box::new(BitbucketProvider),
        _ => return Err(format!("Unsupported provider: {}", provider)),
    };
    
    let repos = prov.fetch_repositories(&token).await?;

    let conn = db_state.0.lock().map_err(|e| e.to_string())?;
    let mut stmt_insert = conn.prepare(
        "INSERT INTO repositories (
            id, account_id, workspace_id, name, full_name, owner, description, visibility, is_private,
            default_branch, clone_url, html_url, ssh_url, size, language,
            organization, permissions, is_favorite, repo_group, last_updated_at
         ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, 0, NULL, ?18)
         ON CONFLICT(id) DO UPDATE SET
            name = excluded.name,
            full_name = excluded.full_name,
            owner = excluded.owner,
            description = excluded.description,
            visibility = excluded.visibility,
            is_private = excluded.is_private,
            default_branch = excluded.default_branch,
            clone_url = excluded.clone_url,
            html_url = excluded.html_url,
            ssh_url = excluded.ssh_url,
            size = excluded.size,
            language = excluded.language,
            organization = excluded.organization,
            permissions = excluded.permissions,
            last_updated_at = excluded.last_updated_at,
            last_synced_at = CURRENT_TIMESTAMP"
    ).map_err(|e| e.to_string())?;

    let mut active_ids = Vec::new();
    for r in repos {
        active_ids.push(r.id.clone());
        stmt_insert.execute(params![
            r.id,
            account_id,
            workspace_id,
            r.name,
            r.full_name,
            r.owner,
            r.description,
            r.visibility,
            r.is_private,
            r.default_branch,
            r.clone_url,
            r.html_url,
            r.ssh_url,
            r.size,
            r.language,
            r.organization,
            r.permissions,
            r.updated_at
        ]).map_err(|e| e.to_string())?;
    }
    drop(stmt_insert);

    if !active_ids.is_empty() {
        let placeholders = active_ids.iter().map(|_| "?").collect::<Vec<_>>().join(",");
        let sql = format!(
            "DELETE FROM repositories WHERE account_id = ?1 AND id NOT IN ({})",
            placeholders
        );
        let mut params = vec![account_id];
        params.extend(active_ids);
        conn.execute(&sql, rusqlite::params_from_iter(params.iter()))
            .map_err(|e| e.to_string())?;
    } else {
        conn.execute("DELETE FROM repositories WHERE account_id = ?1", params![account_id])
            .map_err(|e| e.to_string())?;
    }

    Ok(())
}

#[tauri::command]
pub async fn get_cached_repositories(
    db_state: tauri::State<'_, DbState>,
    session: tauri::State<'_, CurrentSession>,
    search: Option<String>,
    provider: Option<String>,
    visibility: Option<String>,
    group: Option<String>,
    favorites_only: Option<bool>,
) -> Result<Vec<CachedRepo>, String> {
    let user_id = {
        let session_id = session.0.lock().map_err(|e| e.to_string())?;
        session_id.clone().ok_or("No active application session")?
    };

    let conn = db_state.0.lock().map_err(|e| e.to_string())?;
    
    let mut sql = "
        SELECT r.id, r.account_id, r.name, r.full_name, r.owner, r.description,
               r.html_url, r.clone_url, r.ssh_url, r.visibility, r.default_branch,
               r.size, r.language, r.organization, r.permissions, r.is_favorite,
               r.repo_group, r.last_updated_at, r.last_synced_at
        FROM repositories r
        JOIN accounts a ON r.account_id = a.id
        WHERE a.user_id = ?
    ".to_string();

    let mut query_params: Vec<String> = vec![user_id];

    if let Some(ref s) = search {
        if !s.trim().is_empty() {
            sql.push_str(" AND (r.full_name LIKE ? OR r.description LIKE ?)");
            let term = format!("%{}%", s.trim());
            query_params.push(term.clone());
            query_params.push(term);
        }
    }

    if let Some(ref prov) = provider {
        if !prov.trim().is_empty() {
            sql.push_str(" AND a.provider = ?");
            query_params.push(prov.clone());
        }
    }

    if let Some(ref vis) = visibility {
        if !vis.trim().is_empty() {
            sql.push_str(" AND r.visibility = ?");
            query_params.push(vis.clone());
        }
    }

    if let Some(ref grp) = group {
        sql.push_str(" AND r.repo_group = ?");
        query_params.push(grp.clone());
    }

    if let Some(true) = favorites_only {
        sql.push_str(" AND r.is_favorite = 1");
    }

    sql.push_str(" ORDER BY r.name ASC");

    let mut stmt = conn.prepare(&sql).map_err(|e| e.to_string())?;
    
    let rows = stmt.query_map(
        rusqlite::params_from_iter(query_params.iter()),
        |row| {
            Ok(CachedRepo {
                id: row.get(0)?,
                account_id: row.get(1)?,
                name: row.get(2)?,
                full_name: row.get(3)?,
                owner: row.get(4)?,
                description: row.get(5)?,
                html_url: row.get(6)?,
                clone_url: row.get(7)?,
                ssh_url: row.get(8)?,
                visibility: row.get(9)?,
                default_branch: row.get(10)?,
                size: row.get(11)?,
                language: row.get(12)?,
                organization: row.get(13)?,
                permissions: row.get(14)?,
                is_favorite: row.get::<_, i32>(15)? == 1,
                repo_group: row.get(16)?,
                last_updated_at: row.get(17)?,
                last_synced_at: row.get(18)?,
            })
        }
    ).map_err(|e| e.to_string())?;

    let mut list = Vec::new();
    for r in rows {
        list.push(r.map_err(|e| e.to_string())?);
    }
    Ok(list)
}

#[tauri::command]
pub fn toggle_repo_favorite(
    db_state: tauri::State<'_, DbState>,
    repo_id: String,
    is_favorite: bool,
) -> Result<(), String> {
    let conn = db_state.0.lock().map_err(|e| e.to_string())?;
    conn.execute(
        "UPDATE repositories SET is_favorite = ?1 WHERE id = ?2",
        params![if is_favorite { 1 } else { 0 }, repo_id],
    ).map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn update_repo_group(
    db_state: tauri::State<'_, DbState>,
    repo_id: String,
    group: Option<String>,
) -> Result<(), String> {
    let conn = db_state.0.lock().map_err(|e| e.to_string())?;
    conn.execute(
        "UPDATE repositories SET repo_group = ?1 WHERE id = ?2",
        params![group, repo_id],
    ).map_err(|e| e.to_string())?;
    Ok(())
}

#[derive(Serialize, Deserialize, Clone)]
pub struct CachedAccount {
    pub id: String,
    pub provider: String,
    pub username: String,
    pub display_name: Option<String>,
    pub avatar_url: Option<String>,
    pub authenticated_at: String,
}

#[tauri::command]
pub fn get_accounts(
    db_state: tauri::State<'_, DbState>,
    session: tauri::State<'_, CurrentSession>,
) -> Result<Vec<CachedAccount>, String> {
    let user_id = {
        let session_id = session.0.lock().map_err(|e| e.to_string())?;
        session_id.clone().ok_or("No active application session")?
    };

    let conn = db_state.0.lock().map_err(|e| e.to_string())?;
    let mut stmt = conn.prepare("SELECT id, provider, username, display_name, avatar_url, authenticated_at FROM accounts WHERE user_id = ?1 ORDER BY authenticated_at DESC")
        .map_err(|e| e.to_string())?;
    
    let rows = stmt.query_map(params![user_id], |row| {
        Ok(CachedAccount {
            id: row.get(0)?,
            provider: row.get(1)?,
            username: row.get(2)?,
            display_name: row.get(3)?,
            avatar_url: row.get(4)?,
            authenticated_at: row.get(5)?,
        })
    }).map_err(|e| e.to_string())?;

    let mut list = Vec::new();
    for r in rows {
        list.push(r.map_err(|e| e.to_string())?);
    }
    Ok(list)
}

#[tauri::command]
pub async fn disconnect_account(
    db_state: tauri::State<'_, DbState>,
    account_id: String,
) -> Result<(), String> {
    let conn = db_state.0.lock().map_err(|e| e.to_string())?;
    
    let mut stmt = conn.prepare("SELECT provider, username FROM accounts WHERE id = ?1")
        .map_err(|e| e.to_string())?;
    let (provider, username): (String, String) = stmt.query_row(
        params![account_id],
        |row| Ok((row.get(0)?, row.get(1)?))
    ).map_err(|_| "Account not found".to_string())?;
    drop(stmt);

    let _ = crate::integrations::auth::delete_token(&provider, &username);

    conn.execute("DELETE FROM accounts WHERE id = ?1", params![account_id])
        .map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
pub async fn validate_account(
    db_state: tauri::State<'_, DbState>,
    account_id: String,
) -> Result<UserProfile, String> {
    let (provider, username) = {
        let conn = db_state.0.lock().map_err(|e| e.to_string())?;
        let mut stmt = conn.prepare("SELECT provider, username FROM accounts WHERE id = ?1")
            .map_err(|e| e.to_string())?;
        
        let res: (String, String) = stmt.query_row(
            params![account_id],
            |row| Ok((row.get(0)?, row.get(1)?))
        ).map_err(|_| "Account not found".to_string())?;
        res
    };

    let token = crate::integrations::auth::get_token(&provider, &username)?;
    authenticate_git_provider(provider, token).await
}

#[tauri::command]
pub async fn clone_repository(
    db_state: tauri::State<'_, DbState>,
    repo_id: String,
    target_path: String,
) -> Result<String, String> {
    let (clone_url, provider, username) = {
        let conn = db_state.0.lock().map_err(|e| e.to_string())?;
        
        let mut stmt = conn.prepare("SELECT clone_url, account_id FROM repositories WHERE id = ?1")
            .map_err(|e| e.to_string())?;
        let (clone_url, account_id): (String, String) = stmt.query_row(
            params![repo_id],
            |row| Ok((row.get(0)?, row.get(1)?))
        ).map_err(|_| "Repository not found in local cache".to_string())?;
        
        let mut stmt2 = conn.prepare("SELECT provider, username FROM accounts WHERE id = ?1")
            .map_err(|e| e.to_string())?;
        let (provider, username): (String, String) = stmt2.query_row(
            params![account_id],
            |row| Ok((row.get(0)?, row.get(1)?))
        ).map_err(|_| "Account not found for this repository".to_string())?;
        
        (clone_url, provider, username)
    };

    let token = crate::integrations::auth::get_token(&provider, &username)?;

    let mut args = vec!["clone".to_string()];
    let final_url = if !token.trim().is_empty() && clone_url.starts_with("https://") {
        clone_url.replacen("https://", &format!("https://{}:x-oauth-basic@", token.trim()), 1)
    } else { clone_url };

    args.push(final_url);
    args.push(target_path.clone());

    let output = Command::new("git")
        .args(&args)
        .output()
        .map_err(|e| format!("Failed to execute git clone: {}", e))?;

    if output.status.success() {
        Ok(format!("Successfully cloned repository into {}", target_path))
    } else {
        let err = String::from_utf8_lossy(&output.stderr).to_string();
        Err(err)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::db::init_db;
    use std::sync::Mutex;
    use std::path::PathBuf;
    use tauri::Manager;

    #[test]
    fn test_register_and_login() {
        tauri::async_runtime::block_on(async {
            let test_dir = PathBuf::from("./test_data_dir");
            let _ = std::fs::remove_dir_all(&test_dir);
            let conn = init_db(test_dir.clone()).unwrap();
            let db_state = DbState(Mutex::new(conn));
            let session = CurrentSession(Mutex::new(None));

            let app = tauri::test::mock_app();
            app.manage(db_state);
            app.manage(session);

            let state = app.state::<DbState>();
            let sess_state = app.state::<CurrentSession>();

            let email = "Test@Example.com".to_string();
            let password = "my_secure_password".to_string();

            // Register
            let user = register_user(state.clone(), sess_state.clone(), email.clone(), password.clone()).await.unwrap();
            assert_eq!(user.email, email.to_lowercase());

            // Login with exact casing
            let logged_in = login_user(state.clone(), sess_state.clone(), email.clone(), password.clone()).await.unwrap();
            assert_eq!(logged_in.email, email.to_lowercase());

            // Login with lowercase casing
            let login_lower = login_user(state.clone(), sess_state.clone(), "test@example.com".to_string(), password.clone()).await;
            assert!(login_lower.is_ok(), "Login with lowercase email should succeed");

            // Clean up
            let _ = std::fs::remove_dir_all(&test_dir);
        });
    }

    #[test]
    fn test_legacy_data_migration() {
        tauri::async_runtime::block_on(async {
            let test_dir = PathBuf::from("./test_data_dir_legacy");
            let _ = std::fs::remove_dir_all(&test_dir);
            std::fs::create_dir_all(&test_dir).unwrap();
            
            let db_path = test_dir.join("platform_state.db");
            let conn = rusqlite::Connection::open(&db_path).unwrap();
            
            // Create legacy tables (before authentication was added)
            conn.execute(
                "CREATE TABLE workspaces (
                    id TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
                )",
                [],
            ).unwrap();
            conn.execute(
                "CREATE TABLE accounts (
                    id TEXT PRIMARY KEY,
                    provider TEXT NOT NULL,
                    username TEXT NOT NULL,
                    authenticated_at DATETIME DEFAULT CURRENT_TIMESTAMP
                )",
                [],
            ).unwrap();
            conn.execute(
                "CREATE TABLE repositories (
                    id TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    clone_url TEXT NOT NULL,
                    html_url TEXT NOT NULL,
                    ssh_url TEXT NOT NULL,
                    default_branch TEXT NOT NULL,
                    visibility TEXT NOT NULL,
                    size INTEGER NOT NULL
                )",
                [],
            ).unwrap();

            // Run the app's db initialization which runs migrate_schema
            drop(conn);
            let conn = init_db(test_dir.clone()).unwrap();

            // Now tables have been migrated, and workspaces / accounts columns exist and are nullable!
            // Let's insert legacy data (where user_id is NULL)
            conn.execute(
                "INSERT INTO workspaces (id, name) VALUES ('legacy-ws', 'Legacy Workspace')",
                [],
            ).unwrap();
            conn.execute(
                "INSERT INTO accounts (id, provider, username) VALUES ('legacy-acc', 'github', 'legacy-user')",
                [],
            ).unwrap();

            let db_state = DbState(Mutex::new(conn));
            let session = CurrentSession(Mutex::new(None));

            let app = tauri::test::mock_app();
            app.manage(db_state);
            app.manage(session);

            let state = app.state::<DbState>();
            let sess_state = app.state::<CurrentSession>();

            // Register
            let user = register_user(state.clone(), sess_state.clone(), "migration@example.com".to_string(), "password123".to_string()).await.unwrap();

            // Verify they were migrated
            let conn_ref = state.0.lock().unwrap();
            let ws_user_id: Option<String> = conn_ref.query_row(
                "SELECT user_id FROM workspaces WHERE id = 'legacy-ws'",
                [],
                |row| row.get(0)
            ).unwrap();
            let acc_user_id: Option<String> = conn_ref.query_row(
                "SELECT user_id FROM accounts WHERE id = 'legacy-acc'",
                [],
                |row| row.get(0)
            ).unwrap();

            assert_eq!(ws_user_id, Some(user.id.clone()));
            assert_eq!(acc_user_id, Some(user.id.clone()));

            // Clean up
            let _ = std::fs::remove_dir_all(&test_dir);
        });
    }
}
