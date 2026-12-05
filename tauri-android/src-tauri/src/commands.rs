//! Tauri 커맨드 핸들러

use crate::database::{Database, DatabaseResult};
use crate::models::*;
use crate::services::*;
use std::sync::Arc;
use tauri::{command, State, Window};
use tauri_plugin_notification::NotificationExt;
use tauri_plugin_clipboard::ClipboardExt;
use tauri_plugin_dialog::DialogExt;
use tauri_plugin_fs::FsExt;
use tauri_plugin_shell::ShellExt;
use tracing::{debug, info, warn, error};

#[command]
pub async fn get_documents(
    root: Option<String>,
    dir: Option<String>,
    limit: Option<i32>,
    offset: Option<i32>,
    db: State<'_, Arc<Database>>,
) -> Result<Vec<Document>, String> {
    db.get_documents(root.as_deref(), dir.as_deref(), limit, offset)
        .map_err(|e| e.to_string())
}

#[command]
pub async fn get_document(
    root: String,
    path: String,
    db: State<'_, Arc<Database>>,
) -> Result<Option<Document>, String> {
    db.get_document(&root, &path).map_err(|e| e.to_string())
}

#[command]
pub async fn search_documents(
    query: String,
    root: Option<String>,
    limit: Option<i32>,
    db: State<'_, Arc<Database>>,
) -> Result<Vec<Document>, String> {
    db.search_documents(&query, root.as_deref(), limit).map_err(|e| e.to_string())
}

#[command]
pub async fn get_tags(db: State<'_, Arc<Database>>) -> Result<Vec<Tag>, String> {
    db.get_tags().map_err(|e| e.to_string())
}

#[command]
pub async fn get_documents_by_tag(
    tag: String,
    root: Option<String>,
    db: State<'_, Arc<Database>>,
) -> Result<Vec<Document>, String> {
    db.get_documents_by_tag(&tag, root.as_deref()).map_err(|e| e.to_string())
}

#[command]
pub async fn toggle_complete(
    document_id: String,
    db: State<'_, Arc<Database>>,
) -> Result<Progress, String> {
    db.toggle_complete(&document_id).map_err(|e| e.to_string())
}

#[command]
pub async fn get_progress(
    root: Option<String>,
    db: State<'_, Arc<Database>>,
) -> Result<(i32, i32, f32), String> {
    db.get_overall_progress(root.as_deref()).map_err(|e| e.to_string())
}

#[command]
pub async fn get_memo(
    document_id: String,
    db: State<'_, Arc<Database>>,
) -> Result<Option<Memo>, String> {
    db.get_memo(&document_id).map_err(|e| e.to_string())
}

#[command]
pub async fn save_memo(
    document_id: String,
    content: String,
    db: State<'_, Arc<Database>>,
) -> Result<Memo, String> {
    db.save_memo(&document_id, &content).map_err(|e| e.to_string())
}

#[command]
pub async fn delete_memo(
    document_id: String,
    db: State<'_, Arc<Database>>,
) -> Result<(), String> {
    db.delete_memo(&document_id).map_err(|e| e.to_string())
}

#[command]
pub async fn get_checklist(
    document_id: String,
    db: State<'_, Arc<Database>>,
) -> Result<Vec<ChecklistItem>, String> {
    db.get_checklist(&document_id).map_err(|e| e.to_string())
}

#[command]
pub async fn update_checklist(
    document_id: String,
    items: Vec<ChecklistItem>,
    db: State<'_, Arc<Database>>,
) -> Result<(), String> {
    db.update_checklist(&document_id, items).map_err(|e| e.to_string())
}

#[command]
pub async fn get_favorites(db: State<'_, Arc<Database>>) -> Result<Vec<Favorite>, String> {
    db.get_favorites().map_err(|e| e.to_string())
}

#[command]
pub async fn toggle_favorite(
    document_id: String,
    db: State<'_, Arc<Database>>,
) -> Result<bool, String> {
    db.toggle_favorite(&document_id).map_err(|e| e.to_string())
}

#[command]
pub async fn get_recent(
    limit: Option<i32>,
    db: State<'_, Arc<Database>>,
) -> Result<Vec<Recent>, String> {
    db.get_recent(limit).map_err(|e| e.to_string())
}

#[command]
pub async fn add_recent(
    document_id: String,
    db: State<'_, Arc<Database>>,
) -> Result<(), String> {
    db.add_recent(&document_id).map_err(|e| e.to_string())
}

#[command]
pub async fn search(
    query: String,
    root: Option<String>,
    limit: Option<i32>,
    db: State<'_, Arc<Database>>,
) -> Result<Vec<Document>, String> {
    db.search_documents(&query, root.as_deref(), limit).map_err(|e| e.to_string())
}

#[command]
pub async fn get_settings(db: State<'_, Arc<Database>>) -> Result<Vec<Setting>, String> {
    db.get_all_settings().map_err(|e| e.to_string())
}

#[command]
pub async fn update_setting(
    key: String,
    value: String,
    db: State<'_, Arc<Database>>,
) -> Result<(), String> {
    db.update_setting(&key, &value).map_err(|e| e.to_string())
}

#[command]
pub async fn sync_data(
    _window: Window,
    sync_service: State<'_, Arc<SyncService>>,
) -> Result<SyncResult, String> {
    sync_service.sync_all().await.map_err(|e| e.to_string())
}

#[command]
pub async fn schedule_notification(
    title: String,
    body: String,
    scheduled_at: Option<String>,
    notification_service: State<'_, Arc<NotificationService>>,
) -> Result<String, String> {
    notification_service.schedule(title, body, scheduled_at).await.map_err(|e| e.to_string())
}

#[command]
pub async fn cancel_notification(
    id: String,
    notification_service: State<'_, Arc<NotificationService>>,
) -> Result<(), String> {
    notification_service.cancel(&id).await.map_err(|e| e.to_string())
}

#[command]
pub async fn export_data(
    _window: Window,
    sync_service: State<'_, Arc<SyncService>>,
) -> Result<String, String> {
    sync_service.export().await.map_err(|e| e.to_string())
}

#[command]
pub async fn import_data(
    _window: Window,
    data: String,
    sync_service: State<'_, Arc<SyncService>>,
) -> Result<(), String> {
    sync_service.import(&data).await.map_err(|e| e.to_string())
}

#[command]
pub async fn get_document_count(
    root: String,
    db: State<'_, Arc<Database>>,
) -> Result<i32, String> {
    let conn = db.get_connection();
    let conn = conn.lock().unwrap();
    let mut stmt = conn.prepare("SELECT COUNT(*) FROM documents WHERE root = ?1").map_err(|e| e.to_string())?;
    let count: i32 = stmt.query_row([&root], |row| row.get(0)).map_err(|e| e.to_string())?;
    Ok(count)
}

#[command]
pub async fn open_external_url(url: String, window: Window) -> Result<(), String> {
    window.shell().open(&url, None).map_err(|e| e.to_string())
}

#[command]
pub async fn copy_to_clipboard(text: String, window: Window) -> Result<(), String> {
    window.clipboard().write_text(text).map_err(|e| e.to_string())
}

#[command]
pub async fn read_file(window: Window) -> Result<Option<String>, String> {
    let result = window.dialog().file().pick_file().map_err(|e| e.to_string())?;
    if let Some(path) = result {
        std::fs::read_to_string(path).map(Some).map_err(|e| e.to_string())
    } else {
        Ok(None)
    }
}

#[command]
pub async fn save_file(window: Window, content: String, suggested_name: String) -> Result<(), String> {
    let path = window.dialog().file().save_file(Some(suggested_name)).map_err(|e| e.to_string())?;
    if let Some(path) = path {
        std::fs::write(path, content).map_err(|e| e.to_string())
    }
    Ok(())
}

#[command]
pub async fn show_notification(
    title: String,
    body: String,
    window: Window,
) -> Result<(), String> {
    window.notification()
        .builder()
        .title(title)
        .body(body)
        .show()
        .map_err(|e| e.to_string())
}

#[command]
pub async fn get_app_version() -> Result<String, String> {
    Ok(env!("CARGO_PKG_VERSION").to_string())
}

#[command]
pub async fn get_platform() -> Result<String, String> {
    #[cfg(target_os = "android")]
    return Ok("android".to_string());
    #[cfg(target_os = "windows")]
    return Ok("windows".to_string());
    #[cfg(target_os = "macos")]
    return Ok("macos".to_string());
    #[cfg(target_os = "linux")]
    return Ok("linux".to_string());
    #[cfg(target_os = "ios")]
    return Ok("ios".to_string());
    #[cfg(not(any(target_os = "android", target_os = "windows", target_os = "macos", target_os = "linux", target_os = "ios")))]
    return Ok("unknown".to_string());
}