use tauri::menu::{Menu, MenuItem, PredefinedMenuItem, Submenu};
use tauri::{AppHandle, Emitter, Manager, Runtime};

use crate::exit;
use crate::store::NotesStore;

pub const NEW_NOTE_ID: &str = "new_note";
pub const QUIT_ID: &str = "quit";

pub const EVENT_NOTE_CREATED: &str = "note-created";
pub const EVENT_BACKEND_ERROR: &str = "backend-error";

/// Нативное меню. «Выйти» — свой пункт, а не предопределённый: предопределённый
/// Quit на macOS завершает процесс в обход нашего протокола дозаписи правок.
/// Меню «Правка» обязательно: без него на macOS в WebView не работают Cmd+C/V/Z.
pub fn build<R: Runtime>(app: &AppHandle<R>) -> tauri::Result<Menu<R>> {
    let new_note = MenuItem::with_id(app, NEW_NOTE_ID, "Новая заметка", true, Some("CmdOrCtrl+N"))?;
    let quit = MenuItem::with_id(app, QUIT_ID, "Выйти", true, Some("CmdOrCtrl+Q"))?;

    let edit = Submenu::with_items(
        app,
        "Правка",
        true,
        &[
            &PredefinedMenuItem::undo(app, Some("Отменить"))?,
            &PredefinedMenuItem::redo(app, Some("Повторить"))?,
            &PredefinedMenuItem::separator(app)?,
            &PredefinedMenuItem::cut(app, Some("Вырезать"))?,
            &PredefinedMenuItem::copy(app, Some("Копировать"))?,
            &PredefinedMenuItem::paste(app, Some("Вставить"))?,
            &PredefinedMenuItem::select_all(app, Some("Выделить всё"))?,
        ],
    )?;

    let window = Submenu::with_items(
        app,
        "Окно",
        true,
        &[
            &PredefinedMenuItem::minimize(app, Some("Свернуть"))?,
            &PredefinedMenuItem::fullscreen(app, Some("Во весь экран"))?,
        ],
    )?;

    #[cfg(target_os = "macos")]
    {
        let app_menu = Submenu::with_items(
            app,
            "Заметки и сфера",
            true,
            &[
                &PredefinedMenuItem::about(app, Some("О программе"), None)?,
                &PredefinedMenuItem::separator(app)?,
                &PredefinedMenuItem::hide(app, Some("Скрыть"))?,
                &PredefinedMenuItem::hide_others(app, Some("Скрыть остальные"))?,
                &PredefinedMenuItem::show_all(app, Some("Показать все"))?,
                &PredefinedMenuItem::separator(app)?,
                &quit,
            ],
        )?;
        let file = Submenu::with_items(
            app,
            "Файл",
            true,
            &[
                &new_note,
                &PredefinedMenuItem::separator(app)?,
                &PredefinedMenuItem::close_window(app, Some("Закрыть окно"))?,
            ],
        )?;
        Menu::with_items(app, &[&app_menu, &file, &edit, &window])
    }

    #[cfg(not(target_os = "macos"))]
    {
        let file = Submenu::with_items(
            app,
            "Файл",
            true,
            &[&new_note, &PredefinedMenuItem::separator(app)?, &quit],
        )?;
        Menu::with_items(app, &[&file, &edit, &window])
    }
}

pub fn handle_event<R: Runtime>(app: &AppHandle<R>, id: &str) {
    match id {
        NEW_NOTE_ID => create_from_menu(app),
        QUIT_ID => exit::request(app),
        _ => {}
    }
}

/// Заметку создаёт сам Rust и отправляет её фронту событием целиком:
/// фронту не нужно перечитывать список (get_notes отвечает 2 секунды).
fn create_from_menu<R: Runtime>(app: &AppHandle<R>) {
    let app = app.clone();
    // Файловый ввод-вывод уводим с главного потока, на котором приходят события меню.
    tauri::async_runtime::spawn_blocking(move || {
        let result = app.state::<NotesStore>().create();
        let emitted = match result {
            Ok(note) => app.emit(EVENT_NOTE_CREATED, note),
            Err(err) => app.emit(EVENT_BACKEND_ERROR, err.payload()),
        };
        if let Err(e) = emitted {
            eprintln!("failed to emit menu result: {e}");
        }
    });
}
