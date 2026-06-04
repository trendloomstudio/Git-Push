use std::process::Command;
use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct EditorInfo {
    pub id: String,
    pub name: String,
    pub icon: String,
}

pub fn get_supported_editors() -> Vec<EditorInfo> {
    vec![
        EditorInfo { id: "vscode".into(), name: "VS Code".into(), icon: "vscode".into() },
        EditorInfo { id: "cursor".into(), name: "Cursor".into(), icon: "cursor".into() },
        EditorInfo { id: "windsurf".into(), name: "Windsurf".into(), icon: "windsurf".into() },
        EditorInfo { id: "intellij".into(), name: "IntelliJ IDEA".into(), icon: "intellij".into() },
        EditorInfo { id: "android-studio".into(), name: "Android Studio".into(), icon: "android-studio".into() },
        EditorInfo { id: "xcode".into(), name: "Xcode".into(), icon: "xcode".into() },
    ]
}

pub fn open_in_editor(path: &str, editor_id: &str) -> Result<(), String> {
    let (cmd_name, args) = match editor_id {
        "vscode" | "code" => ("code", vec![path]),
        "cursor" => ("cursor", vec![path]),
        "windsurf" => ("windsurf", vec![path]),
        "intellij" => ("idea", vec![path]),
        "android-studio" => ("studio", vec![path]),
        "xcode" => ("open", vec!["-a", "Xcode", path]),
        _ => return Err(format!("Unsupported editor: {}", editor_id)),
    };

    #[cfg(target_os = "windows")]
    let mut cmd = if editor_id == "xcode" {
         return Err("Xcode is only supported on macOS".into());
    } else {
        let mut c = Command::new("cmd");
        c.args(["/C", cmd_name]);
        c.args(&args);
        c
    };

    #[cfg(not(target_os = "windows"))]
    let mut cmd = {
        let mut c = Command::new(cmd_name);
        c.args(&args);
        c
    };

    cmd.spawn().map(|_| ()).map_err(|e| format!("Failed to open {}: {}. Ensure it is installed and in your PATH.", editor_id, e))
}
