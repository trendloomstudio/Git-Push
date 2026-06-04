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
pub async fn verify_remote_access(path: String, url: String, token: Option<String>) -> Result<(), String> {
    check_git_repo(&path)?;
    let url_trimmed = url.trim();
    if url_trimmed.is_empty() {
        return Err("Remote URL is empty".to_string());
    }

    let test_url = if let Some(ref t) = token {
        let t_trimmed = t.trim();
        if !t_trimmed.is_empty() && url_trimmed.starts_with("https://") {
            url_trimmed.replacen("https://", &format!("https://{}:x-oauth-basic@", t_trimmed), 1)
        } else {
            url_trimmed.to_string()
        }
    } else {
        url_trimmed.to_string()
    };

    match run_git(&["ls-remote", &test_url, "HEAD"], &path) {
        Ok(_) => Ok(()),
        Err(e) => {
            let err_msg = e.to_string();
            if err_msg.contains("Authentication failed") || err_msg.contains("could not read Username") || err_msg.contains("Permission denied") {
                Err("Authentication failed. Please check your credentials or Token.".to_string())
            } else if err_msg.contains("not found") || err_msg.contains("Repository not found") {
                Err("Repository not found. Please verify the remote URL.".to_string())
            } else if err_msg.contains("Could not resolve host") || err_msg.contains("network") {
                Err("Network error. Please check your internet connection.".to_string())
            } else {
                Err(format!("Access verification failed: {}", err_msg.trim()))
            }
        }
    }
}

#[tauri::command]
pub async fn git_push(
    app: tauri::AppHandle,
    path: String,
    message: String,
    token: Option<String>,
    force: Option<bool>,
) -> Result<Vec<GitResult>, String> {
    let msg = sanitize_message(&message)?;
    check_git_repo(&path)?;

    // Retrieve original configured remote origin URL
    let remote_url = match run_git(&["remote", "get-url", "origin"], &path) {
        Ok(url) => url.trim().to_string(),
        Err(_) => "".to_string(),
    };

    let push_target = if let Some(ref t) = token {
        let t_trimmed = t.trim();
        if !t_trimmed.is_empty() && remote_url.starts_with("https://") {
            remote_url.replacen("https://", &format!("https://{}:x-oauth-basic@", t_trimmed), 1)
        } else {
            "origin".to_string()
        }
    } else {
        "origin".to_string()
    };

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

    let is_force = force.unwrap_or(false);
    let mut push_args = vec!["push"];
    if is_force {
        push_args.push("-f");
    }
    if push_target == "origin" {
        push_args.extend(&["origin", "main"]);
    } else {
        push_args.extend(&[&push_target, "main"]);
    }

    let (push_ok, push_out) = exec(&push_args, &path);
    emit(&app, "git push", &push_out, push_ok);
    results.push(GitResult { success: push_ok, stdout: push_out, step: "git push origin main".into() });

    Ok(results)
}

#[tauri::command]
pub fn get_project_dir() -> Result<String, String> {
    std::env::current_dir()
        .map(|p| p.to_string_lossy().to_string())
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub fn initialize_git_repo(path: String) -> Result<(), String> {
    if path.is_empty() {
        return Err("No folder selected".to_string());
    }
    if !Path::new(&path).exists() {
        return Err("Path does not exist".to_string());
    }
    run_git(&["init"], &path)?;
    run_git(&["checkout", "-b", "main"], &path)
        .or_else(|_| run_git(&["branch", "-m", "main"], &path))
        .map(|_| ())
}

#[tauri::command]
pub async fn git_pull(path: String, token: Option<String>) -> Result<String, String> {
    check_git_repo(&path)?;
    // Retrieve original configured remote origin URL
    let remote_url = match run_git(&["remote", "get-url", "origin"], &path) {
        Ok(url) => url.trim().to_string(),
        Err(_) => "".to_string(),
    };

    let pull_target = if let Some(ref t) = token {
        let t_trimmed = t.trim();
        if !t_trimmed.is_empty() && remote_url.starts_with("https://") {
            remote_url.replacen("https://", &format!("https://{}:x-oauth-basic@", t_trimmed), 1)
        } else {
            "origin".to_string()
        }
    } else {
        "origin".to_string()
    };

    let pull_args = if pull_target == "origin" {
        vec!["pull", "origin", "main", "--allow-unrelated-histories", "--no-rebase"]
    } else {
        vec!["pull", &pull_target, "main", "--allow-unrelated-histories", "--no-rebase"]
    };

    run_git(&pull_args, &path)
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
