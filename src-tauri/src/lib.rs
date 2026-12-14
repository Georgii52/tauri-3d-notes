mod commands;
mod error;
mod exit;
mod menu;
mod store;

use tauri::{Manager, RunEvent, WindowEvent};

use exit::ExitState;
use store::NotesStore;

const NOTES_FILE: &str = "notes.json";

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let app = tauri::Builder::default()
        .manage(ExitState::default())
        .setup(|app| {
            let data_dir = app.path().app_data_dir()?;
            app.manage(NotesStore::new(data_dir.join(NOTES_FILE)));
            app.set_menu(menu::build(app.handle())?)?;
            Ok(())
        })
        .on_menu_event(|app, event| menu::handle_event(app, event.id().as_ref()))
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                api.prevent_close();
                exit::request(window.app_handle());
            }
        })
        .invoke_handler(tauri::generate_handler![
            commands::get_notes,
            commands::create_note,
            commands::update_note,
            commands::delete_note,
            commands::quit_app,
        ])
        .build(tauri::generate_context!());

    let app = match app {
        Ok(app) => app,
        Err(e) => {
            eprintln!("failed to start application: {e}");
            std::process::exit(1);
        }
    };

    app.run(|app, event| {
        // code: None — выход снаружи (Quit из Dock); наш app.exit(0) идёт с кодом.
        if let RunEvent::ExitRequested {
            api, code: None, ..
        } = event
            && !app.state::<ExitState>().is_requested()
        {
            api.prevent_exit();
            exit::request(app);
        }
    });
}
