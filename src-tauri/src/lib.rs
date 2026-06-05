mod commands;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_shell::init())
        .invoke_handler(tauri::generate_handler![
            // Repository
            commands::validate_git_repo,
            commands::get_project_dir,
            commands::get_repo_info,
            commands::get_repo_status,
            // Remote & Auth
            commands::get_git_remote,
            commands::set_git_remote,
            commands::verify_remote_access,
            // Branches
            commands::list_branches,
            commands::create_branch,
            commands::switch_branch,
            commands::rename_branch,
            commands::delete_branch,
            commands::fetch_remote,
            commands::pull_branch,
            // Files & Diff
            commands::get_file_changes,
            commands::get_file_diff,
            // History
            commands::get_commit_history,
            commands::search_commits,
            // Undo & Stash
            commands::undo_last_commit,
            commands::list_stashes,
            commands::create_stash,
            commands::apply_stash,
            commands::drop_stash,
            commands::pop_stash,
            // Tags
            commands::list_tags,
            commands::create_tag,
            commands::delete_tag,
            commands::push_tag,
            // Submodules
            commands::list_submodules,
            commands::init_submodules,
            commands::update_submodules,
            // Hooks
            commands::list_hooks,
            commands::save_hook,
            commands::delete_hook,
            // Integrations
            commands::open_in_vscode,
            commands::open_in_editor,
            commands::export_logs,
            // Deploy
            commands::stage_and_commit,
            commands::push_only,
            commands::git_push,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
