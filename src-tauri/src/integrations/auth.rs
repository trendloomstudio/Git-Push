use keyring_core::Entry;

pub fn save_token(provider: &str, username: &str, token: &str) -> Result<(), String> {
    let service = format!("gitpushstudio.{}", provider.to_lowercase());
    let entry = Entry::new(&service, username).map_err(|e| e.to_string())?;
    entry.set_password(token).map_err(|e| e.to_string())?;
    Ok(())
}

pub fn get_token(provider: &str, username: &str) -> Result<String, String> {
    let service = format!("gitpushstudio.{}", provider.to_lowercase());
    let entry = Entry::new(&service, username).map_err(|e| e.to_string())?;
    entry.get_password().map_err(|e| e.to_string())
}

pub fn delete_token(provider: &str, username: &str) -> Result<(), String> {
    let service = format!("gitpushstudio.{}", provider.to_lowercase());
    let entry = Entry::new(&service, username).map_err(|e| e.to_string())?;
    let _ = entry.delete_credential();
    Ok(())
}
