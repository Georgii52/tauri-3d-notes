use std::time::Duration;

use tauri::{AppHandle, State};

use crate::error::AppResult;
use crate::store::{Note, NotesStore};

const GET_NOTES_DELAY: Duration = Duration::from_secs(2);

// async: синхронная команда идёт в главном потоке, и sleep заморозил бы окно.

#[tauri::command]
pub async fn get_notes(store: State<'_, NotesStore>) -> AppResult<Vec<Note>> {
    tokio::time::sleep(GET_NOTES_DELAY).await;
    store.list()
}

#[tauri::command]
pub async fn create_note(store: State<'_, NotesStore>) -> AppResult<Note> {
    store.create()
}

#[tauri::command]
pub async fn update_note(
    store: State<'_, NotesStore>,
    note_id: String,
    title: String,
    body: String,
) -> AppResult<Note> {
    store.update(&note_id, title, body)
}

#[tauri::command]
pub async fn delete_note(store: State<'_, NotesStore>, note_id: String) -> AppResult<()> {
    store.delete(&note_id)
}

/// Фронт вызывает после дозаписи отложенных сохранений (см. exit.rs).
#[tauri::command]
pub fn quit_app(app: AppHandle) -> AppResult<()> {
    app.exit(0);
    Ok(())
}
