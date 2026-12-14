use std::fs::{self, File};
use std::io::Write;
use std::path::{Path, PathBuf};
use std::sync::{Mutex, MutexGuard};
use std::time::{SystemTime, UNIX_EPOCH};

use serde::{Deserialize, Serialize};

use crate::error::{AppError, AppResult};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Note {
    pub id: String,
    pub title: String,
    pub body: String,
    /// Unix-время в миллисекундах.
    pub updated_at: u64,
}

/// Владелец файла `notes.json`. Других мест, которые читают или пишут этот файл, нет.
///
/// Файл читается лениво при первом обращении и дальше живёт в памяти.
/// Все изменения идут через `mutate`: копия списка -> правка -> запись на диск ->
/// только после успешной записи копия становится новым состоянием. Если запись
/// упала, память и диск остаются согласованными.
pub struct NotesStore {
    path: PathBuf,
    cache: Mutex<Option<Vec<Note>>>,
}

impl NotesStore {
    pub fn new(path: PathBuf) -> Self {
        Self {
            path,
            cache: Mutex::new(None),
        }
    }

    pub fn list(&self) -> AppResult<Vec<Note>> {
        let mut guard = self.lock()?;
        if let Some(notes) = guard.as_ref() {
            return Ok(notes.clone());
        }
        let notes = read_notes(&self.path)?;
        *guard = Some(notes.clone());
        Ok(notes)
    }

    pub fn create(&self) -> AppResult<Note> {
        let note = Note {
            id: uuid::Uuid::new_v4().to_string(),
            title: String::new(),
            body: String::new(),
            updated_at: now_ms()?,
        };
        let created = note.clone();
        self.mutate(move |notes| {
            notes.push(note);
            Ok(())
        })?;
        Ok(created)
    }

    pub fn update(&self, note_id: &str, title: String, body: String) -> AppResult<Note> {
        let updated_at = now_ms()?;
        self.mutate(|notes| {
            let note = notes
                .iter_mut()
                .find(|n| n.id == note_id)
                .ok_or_else(|| AppError::NotFound(note_id.to_owned()))?;
            note.title = title;
            note.body = body;
            note.updated_at = updated_at;
            Ok(note.clone())
        })
    }

    pub fn delete(&self, note_id: &str) -> AppResult<()> {
        self.mutate(|notes| {
            let before = notes.len();
            notes.retain(|n| n.id != note_id);
            if notes.len() == before {
                return Err(AppError::NotFound(note_id.to_owned()));
            }
            Ok(())
        })
    }

    fn lock(&self) -> AppResult<MutexGuard<'_, Option<Vec<Note>>>> {
        self.cache.lock().map_err(|_| AppError::StorePoisoned)
    }

    /// Мьютекс держится на всё чтение-изменение-запись, поэтому параллельные
    /// команды не перетирают друг друга и файл пишется строго по очереди.
    fn mutate<T>(&self, f: impl FnOnce(&mut Vec<Note>) -> AppResult<T>) -> AppResult<T> {
        let mut guard = self.lock()?;
        let mut notes = match guard.as_ref() {
            Some(notes) => notes.clone(),
            None => read_notes(&self.path)?,
        };
        let out = f(&mut notes)?;
        write_notes(&self.path, &notes)?;
        *guard = Some(notes);
        Ok(out)
    }
}

fn read_notes(path: &Path) -> AppResult<Vec<Note>> {
    match fs::read_to_string(path) {
        Ok(raw) if raw.trim().is_empty() => Ok(Vec::new()),
        Ok(raw) => serde_json::from_str(&raw).map_err(AppError::Corrupted),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(Vec::new()),
        Err(e) => Err(AppError::Io(e)),
    }
}

/// Атомарная запись: пишем во временный файл рядом, fsync, затем rename.
/// Если процесс умрёт посреди записи, `notes.json` останется целым.
fn write_notes(path: &Path, notes: &[Note]) -> AppResult<()> {
    if let Some(dir) = path.parent() {
        fs::create_dir_all(dir)?;
    }
    let json = serde_json::to_vec_pretty(notes).map_err(AppError::Serialize)?;
    let tmp = path.with_extension("json.tmp");
    {
        let mut file = File::create(&tmp)?;
        file.write_all(&json)?;
        file.sync_all()?;
    }
    fs::rename(&tmp, path)?;
    Ok(())
}

fn now_ms() -> AppResult<u64> {
    let elapsed = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_err(|_| AppError::Clock)?;
    Ok(u64::try_from(elapsed.as_millis()).unwrap_or(u64::MAX))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn temp_store(name: &str) -> (NotesStore, PathBuf) {
        let dir = std::env::temp_dir().join(format!("notes-test-{name}-{}", uuid::Uuid::new_v4()));
        let path = dir.join("notes.json");
        (NotesStore::new(path.clone()), dir)
    }

    #[test]
    fn crud_roundtrip_persists_to_disk() -> AppResult<()> {
        let (store, dir) = temp_store("crud");
        assert!(store.list()?.is_empty());

        let note = store.create()?;
        let updated = store.update(&note.id, "Заголовок".into(), "Текст".into())?;
        assert_eq!(updated.title, "Заголовок");

        // Новое хранилище на том же файле видит изменения.
        let reopened = NotesStore::new(dir.join("notes.json"));
        let notes = reopened.list()?;
        assert_eq!(notes.len(), 1);
        assert_eq!(notes[0].body, "Текст");

        reopened.delete(&note.id)?;
        assert!(matches!(reopened.delete(&note.id), Err(AppError::NotFound(_))));
        let _ = fs::remove_dir_all(dir);
        Ok(())
    }

    #[test]
    fn corrupted_file_is_reported_and_not_overwritten() -> AppResult<()> {
        let (store, dir) = temp_store("corrupt");
        fs::create_dir_all(&dir)?;
        fs::write(dir.join("notes.json"), "{ not json")?;

        assert!(matches!(store.list(), Err(AppError::Corrupted(_))));
        assert!(matches!(store.create(), Err(AppError::Corrupted(_))));
        assert_eq!(fs::read_to_string(dir.join("notes.json"))?, "{ not json");
        let _ = fs::remove_dir_all(dir);
        Ok(())
    }
}
