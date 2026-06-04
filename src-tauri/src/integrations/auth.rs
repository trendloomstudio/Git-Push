pub fn save_token(provider: &str, username: &str, token: &str) -> Result<(), String> {
    // Stored in frontend localStorage; backend stub
    let _ = (provider, username, token);
    Ok(())
}

pub fn get_token(_provider: &str, _username: &str) -> Result<String, String> {
    Ok(String::new())
}

pub fn delete_token(_provider: &str, _username: &str) -> Result<(), String> {
    Ok(())
}
