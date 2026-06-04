mod commands;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_shell::init())
        .invoke_handler(tauri::generate_handler![
            commands::validate_git_repo,
            commands::get_git_remote,
            commands::set_git_remote,
            commands::get_repo_info,
            commands::get_repo_status,
            commands::get_project_dir,
            commands::verify_remote_access,
            commands::list_branches,
            commands::create_branch,
            commands::switch_branch,
            commands::rename_branch,
            commands::delete_branch,
            commands::fetch_remote,
            commands::pull_branch,
            commands::git_push,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
