use std::path::Path;
use std::process::Command;
use serde::{Deserialize, Serialize};
use tauri::Emitter;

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
    pub ahead: u32,
    pub behind: u32,
    pub staged: u32,
    pub unstaged: u32,
    pub untracked: u32,
    pub clean: bool,
}

#[derive(Serialize, Deserialize, Clone)]
pub struct RepoInfo {
    pub path: String,
    pub name: String,
    pub branch: String,
    pub remote: String,
}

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
    if path.is_empty() {
        return Err("No folder selected".to_string());
    }
    if !Path::new(path).exists() {
        return Err("Path does not exist".to_string());
    }
    run_git(&["rev-parse", "--git-dir"], path)
        .map(|_| ())
        .map_err(|_| "Not a Git repository".to_string())
}

fn sanitize_message(msg: &str) -> Result<String, String> {
    let trimmed = msg.trim();
    if trimmed.is_empty() {
        return Err("Commit message cannot be empty".to_string());
    }
    if trimmed.len() > 500 {
        return Err("Commit message too long (max 500 chars)".to_string());
    }
    Ok(trimmed.to_string())
}

// ─── Repository Commands ───────────────────────────────────────────────────

#[tauri::command]
pub fn validate_git_repo(path: String) -> Result<(), String> {
    check_git_repo(&path)
}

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
    let url_trimmed = url.trim();
    if url_trimmed.is_empty() {
        return Err("Remote URL cannot be empty".to_string());
    }
    let has_origin = run_git(&["remote"], &path)
        .map(|out| out.lines().any(|l| l.trim() == "origin"))
        .unwrap_or(false);
    if has_origin {
        run_git(&["remote", "set-url", "origin", url_trimmed], &path)?;
    } else {
        run_git(&["remote", "add", "origin", url_trimmed], &path)?;
    }
    Ok(())
}

#[tauri::command]
pub fn get_repo_info(path: String) -> Result<RepoInfo, String> {
    check_git_repo(&path)?;
    let name = Path::new(&path)
        .file_name()
        .map(|n| n.to_string_lossy().to_string())
        .unwrap_or_else(|| path.clone());
    let branch = run_git(&["rev-parse", "--abbrev-ref", "HEAD"], &path)
        .map(|s| s.trim().to_string())
        .unwrap_or_else(|_| "unknown".to_string());
    let remote = run_git(&["remote", "get-url", "origin"], &path)
        .map(|s| s.trim().to_string())
        .unwrap_or_default();
    Ok(RepoInfo { path, name, branch, remote })
}

#[tauri::command]
pub fn get_repo_status(path: String) -> Result<RepoStatus, String> {
    check_git_repo(&path)?;

    let branch = run_git(&["rev-parse", "--abbrev-ref", "HEAD"], &path)
        .map(|s| s.trim().to_string())
        .unwrap_or_else(|_| "unknown".to_string());

    // ahead/behind
    let (ahead, behind) = run_git(&["rev-list", "--left-right", "--count", "HEAD...@{u}"], &path)
        .map(|s| {
            let parts: Vec<&str> = s.trim().split_whitespace().collect();
            let a = parts.first().and_then(|v| v.parse().ok()).unwrap_or(0);
            let b = parts.get(1).and_then(|v| v.parse().ok()).unwrap_or(0);
            (a, b)
        })
        .unwrap_or((0, 0));

    // status counts
    let (mut staged, mut unstaged, mut untracked) = (0u32, 0u32, 0u32);
    if let Ok(out) = run_git(&["status", "--porcelain"], &path) {
        for line in out.lines() {
            if line.len() < 2 { continue; }
            let x = line.chars().next().unwrap_or(' ');
            let y = line.chars().nth(1).unwrap_or(' ');
            if x == '?' && y == '?' { untracked += 1; continue; }
            if x != ' ' && x != '?' { staged += 1; }
            if y != ' ' && y != '?' { unstaged += 1; }
        }
    }

    let clean = staged == 0 && unstaged == 0 && untracked == 0;
    Ok(RepoStatus { branch, ahead, behind, staged, unstaged, untracked, clean })
}

#[tauri::command]
pub fn get_project_dir() -> Result<String, String> {
    std::env::current_dir()
        .map(|p| p.to_string_lossy().to_string())
        .map_err(|e| e.to_string())
}

// ─── Remote / Auth Commands ────────────────────────────────────────────────

#[tauri::command]
pub async fn verify_remote_access(path: String, url: String, token: Option<String>) -> Result<(), String> {
    check_git_repo(&path)?;
    let url_trimmed = url.trim();
    if url_trimmed.is_empty() {
        return Err("Remote URL is empty".to_string());
    }
    let test_url = if let Some(ref t) = token {
        let t = t.trim();
        if !t.is_empty() && url_trimmed.starts_with("https://") {
            url_trimmed.replacen("https://", &format!("https://{}:x-oauth-basic@", t), 1)
        } else {
            url_trimmed.to_string()
        }
    } else {
        url_trimmed.to_string()
    };
    run_git(&["ls-remote", &test_url, "HEAD"], &path).map(|_| ()).map_err(|e| {
        if e.contains("Authentication failed") || e.contains("could not read Username") || e.contains("Permission denied") {
            "Authentication failed. Check your credentials or token.".to_string()
        } else if e.contains("not found") || e.contains("Repository not found") {
            "Repository not found. Verify the remote URL.".to_string()
        } else if e.contains("Could not resolve host") || e.contains("network") {
            "Network error. Check your internet connection.".to_string()
        } else {
            format!("Access verification failed: {}", e.trim())
        }
    })
}

// ─── Branch Commands ───────────────────────────────────────────────────────

#[tauri::command]
pub fn list_branches(path: String) -> Result<Vec<BranchInfo>, String> {
    check_git_repo(&path)?;
    let current = run_git(&["rev-parse", "--abbrev-ref", "HEAD"], &path)
        .map(|s| s.trim().to_string())
        .unwrap_or_default();

    let local_out = run_git(&["branch", "--format=%(refname:short)"], &path).unwrap_or_default();
    let mut branches: Vec<BranchInfo> = local_out
        .lines()
        .filter(|l| !l.trim().is_empty())
        .map(|l| {
            let name = l.trim().to_string();
            BranchInfo { current: name == current, remote: false, name }
        })
        .collect();

    // remote branches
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
    let name = name.trim();
    if name.is_empty() { return Err("Branch name cannot be empty".to_string()); }
    run_git(&["checkout", "-b", name], &path).map(|_| ())
}

#[tauri::command]
pub fn switch_branch(path: String, name: String) -> Result<(), String> {
    check_git_repo(&path)?;
    run_git(&["checkout", name.trim()], &path).map(|_| ())
}

#[tauri::command]
pub fn rename_branch(path: String, old_name: String, new_name: String) -> Result<(), String> {
    check_git_repo(&path)?;
    let new = new_name.trim();
    if new.is_empty() { return Err("New branch name cannot be empty".to_string()); }
    run_git(&["branch", "-m", old_name.trim(), new], &path).map(|_| ())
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

// ─── Deploy Command ────────────────────────────────────────────────────────

#[tauri::command]
pub async fn git_push(
    app: tauri::AppHandle,
    path: String,
    message: String,
    token: Option<String>,
) -> Result<Vec<GitResult>, String> {
    let msg = sanitize_message(&message)?;
    check_git_repo(&path)?;

    let remote_url = run_git(&["remote", "get-url", "origin"], &path)
        .map(|u| u.trim().to_string())
        .unwrap_or_default();

    let push_target = if let Some(ref t) = token {
        let t = t.trim();
        if !t.is_empty() && remote_url.starts_with("https://") {
            remote_url.replacen("https://", &format!("https://{}:x-oauth-basic@", t), 1)
        } else {
            "origin".to_string()
        }
    } else {
        "origin".to_string()
    };

    // detect current branch
    let branch = run_git(&["rev-parse", "--abbrev-ref", "HEAD"], &path)
        .map(|s| s.trim().to_string())
        .unwrap_or_else(|_| "main".to_string());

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

    let push_args: Vec<&str> = if push_target == "origin" {
        vec!["push", "origin", &branch]
    } else {
        vec!["push", &push_target, &branch]
    };
    let (push_ok, push_out) = exec(&push_args, &path);
    emit(&app, "git push", &push_out, push_ok);
    results.push(GitResult { success: push_ok, stdout: push_out, step: format!("git push origin {}", branch) });

    Ok(results)
}

// ─── Helpers ───────────────────────────────────────────────────────────────

fn exec(args: &[&str], cwd: &str) -> (bool, String) {
    match run_git(args, cwd) {
        Ok(s) => (true, s),
        Err(e) => (false, e),
    }
}

fn emit(app: &tauri::AppHandle, step: &str, output: &str, success: bool) {
    let _ = app.emit("git-log", serde_json::json!({ "step": step, "output": output, "success": success }));
}
