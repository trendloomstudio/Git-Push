mod commands;
pub use commands::{git_push, validate_git_repo, get_git_remote, set_git_remote, verify_remote_access, get_project_dir, initialize_git_repo, git_pull};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_shell::init())
        .invoke_handler(tauri::generate_handler![
            commands::validate_git_repo,
            commands::git_push,
            commands::get_git_remote,
            commands::set_git_remote,
            commands::verify_remote_access,
            commands::get_project_dir,
            commands::initialize_git_repo,
            commands::git_pull
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
