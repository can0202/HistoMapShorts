use keyring::Entry;

const SERVICE_NAME: &str = "app.histomap.shorts";

fn validate_key_name(key: &str) -> Result<(), String> {
    if key.is_empty()
        || !key
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '-')
    {
        return Err("Invalid keychain key name.".to_string());
    }
    Ok(())
}

#[tauri::command]
pub fn set_secret(key: String, value: String) -> Result<(), String> {
    validate_key_name(&key)?;
    let entry = Entry::new(SERVICE_NAME, &key)
        .map_err(|e| format!("Failed to open OS keychain entry: {e}"))?;
    if value.trim().is_empty() {
        let _ = entry.delete_credential();
        return Ok(());
    }
    entry
        .set_password(&value)
        .map_err(|e| format!("Failed to store secret in OS keychain: {e}"))
}

#[tauri::command]
pub fn get_secret(key: String) -> Result<Option<String>, String> {
    validate_key_name(&key)?;
    let entry = Entry::new(SERVICE_NAME, &key)
        .map_err(|e| format!("Failed to open OS keychain entry: {e}"))?;
    match entry.get_password() {
        Ok(secret) => Ok(Some(secret)),
        Err(keyring::Error::NoEntry) => Ok(None),
        Err(e) => Err(format!("Failed to read secret from OS keychain: {e}")),
    }
}

#[tauri::command]
pub fn delete_secret(key: String) -> Result<(), String> {
    validate_key_name(&key)?;
    let entry = Entry::new(SERVICE_NAME, &key)
        .map_err(|e| format!("Failed to open OS keychain entry: {e}"))?;
    match entry.delete_credential() {
        Ok(()) | Err(keyring::Error::NoEntry) => Ok(()),
        Err(e) => Err(format!("Failed to delete secret from OS keychain: {e}")),
    }
}
