use std::path::Path;
use std::process::Command;
use serde::{Deserialize, Serialize};
use tauri::Emitter;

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

#[tauri::command]
pub fn get_repo_status(path: String) -> Result<RepoStatus, String> {
    check_git_repo(&path)?;
    let branch = run_git(&["rev-parse", "--abbrev-ref", "HEAD"], &path)
        .map(|s| s.trim().to_string()).unwrap_or_else(|_| "unknown".to_string());
    let (ahead, behind) = run_git(&["rev-list", "--left-right", "--count", "HEAD...@{u}"], &path)
        .map(|s| {
            let p: Vec<&str> = s.trim().split_whitespace().collect();
            (p.first().and_then(|v| v.parse().ok()).unwrap_or(0),
             p.get(1).and_then(|v| v.parse().ok()).unwrap_or(0))
        }).unwrap_or((0, 0));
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

#[tauri::command]
pub async fn verify_remote_access(path: String, url: String, token: Option<String>) -> Result<(), String> {
    check_git_repo(&path)?;
    let u = url.trim();
    if u.is_empty() { return Err("Remote URL is empty".to_string()); }
    let test_url = if let Some(ref t) = token {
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
}

#[derive(Serialize, Deserialize)]
pub struct PushResult {
    pub success: bool,
    pub output: String,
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
            nothing_to_commit: false,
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
    })
}

/// Push current branch to origin. Requires explicit user invocation.
#[tauri::command]
pub async fn push_only(
    app: tauri::AppHandle,
    path: String,
    token: Option<String>,
) -> Result<PushResult, String> {
    check_git_repo(&path)?;

    let remote_url = run_git(&["remote", "get-url", "origin"], &path)
        .map(|u| u.trim().to_string())
        .unwrap_or_default();

    let push_target = if let Some(ref t) = token {
        let t = t.trim();
        if !t.is_empty() && remote_url.starts_with("https://") {
            remote_url.replacen("https://", &format!("https://{}:x-oauth-basic@", t), 1)
        } else { "origin".to_string() }
    } else { "origin".to_string() };

    let branch = run_git(&["rev-parse", "--abbrev-ref", "HEAD"], &path)
        .map(|s| s.trim().to_string())
        .unwrap_or_else(|_| "main".to_string());

    let (push_ok, push_out) = if push_target == "origin" {
        exec(&["push", "origin", &branch], &path)
    } else {
        exec(&["push", &push_target, &branch], &path)
    };

    emit(&app, "git push", &push_out, push_ok);
    Ok(PushResult { success: push_ok, output: push_out })
}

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
        .map(|u| u.trim().to_string()).unwrap_or_default();
    let push_target = if let Some(ref t) = token {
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
