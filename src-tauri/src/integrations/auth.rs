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

fn secret_entry(name: &str) -> Result<Entry, String> {
    Entry::new("gitpushstudio.integration", name).map_err(|e| e.to_string())
}

/// Store a non-provider integration secret (webhook URL, CI token) in the Keychain.
pub fn save_secret(name: &str, secret: &str) -> Result<(), String> {
    secret_entry(name)?.set_password(secret).map_err(|e| e.to_string())
}

/// Read a stored integration secret. Returns `None` when nothing is stored.
pub fn get_secret(name: &str) -> Option<String> {
    secret_entry(name).ok()?.get_password().ok()
}

/// Whether a usable secret is stored, without returning its value to the caller.
/// Blank values are treated as unset, matching `save_secret` callers that delete
/// instead of storing an empty credential.
pub fn has_secret(name: &str) -> bool {
    get_secret(name).is_some_and(|v| !v.trim().is_empty())
}

pub fn delete_secret(name: &str) -> Result<(), String> {
    // Tolerate a missing entry so clearing an already-empty field is not an error.
    let _ = secret_entry(name)?.delete_credential();
    Ok(())
}
