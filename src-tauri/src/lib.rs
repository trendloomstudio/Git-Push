mod commands;
pub mod integrations;
pub mod db;
use tauri::Manager;
use std::sync::Mutex;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_shell::init())
        .setup(|app| {
            // Configure macOS native Keychain as the default credential store
            let store = apple_native_keyring_store::keychain::Store::new().expect("failed to open Keychain store");
            keyring_core::set_default_store(store);

            let app_data_dir = app.path().app_data_dir().unwrap_or_else(|_| std::path::PathBuf::from("./data"));
            let conn = db::init_db(app_data_dir).expect("failed to initialize SQLite database");
            
            app.manage(db::DbState(Mutex::new(conn)));
            app.manage(commands::CurrentSession(Mutex::new(None)));
            
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            // Application Auth
            commands::register_user,
            commands::login_user,
            commands::logout_user,
            commands::get_current_user,
            // Repository
            commands::validate_git_repo,
            commands::get_project_dir,
            commands::get_repo_info,
            commands::get_repo_status,
            commands::sync_repo_status,
            commands::resolve_local_repo_access,
            // Remote & Auth
            commands::get_git_remote,
            commands::set_git_remote,
            commands::verify_remote_access,
            commands::authenticate_git_provider,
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
            // External Integrations
            commands::get_integration_secret,
            commands::has_integration_secret,
            commands::save_integration_secret,
            commands::delete_integration_secret,
            commands::send_test_webhook,
            commands::get_ci_runs,
            // Deploy
            commands::stage_and_commit,
            commands::push_only,
            commands::git_push,
            // Sync & Auth Caching
            commands::save_auth_account,
            commands::sync_repositories,
            commands::get_cached_repositories,
            commands::toggle_repo_favorite,
            commands::update_repo_group,
            commands::disconnect_account,
            commands::get_accounts,
            commands::validate_account,
            commands::clone_repository,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
