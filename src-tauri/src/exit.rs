//! Выход без потери правок.
//!
//! Последние правки живут на фронте в debounce-таймере, Rust о них ещё не знает.
//! Поэтому любой выход (крестик, Cmd+W, Cmd+Q, пункт меню) идёт одним путём:
//! Rust откладывает закрытие и шлёт `flush-requested`, фронт дописывает всё,
//! что висит в очереди, и вызывает `quit_app`. Если фронт не ответил
//! (завис, упал), через `FLUSH_TIMEOUT` приложение закрывается само.

use std::sync::atomic::{AtomicBool, Ordering};
use std::time::Duration;

use tauri::{AppHandle, Emitter, Manager, Runtime};

pub const EVENT_FLUSH_REQUESTED: &str = "flush-requested";
const FLUSH_TIMEOUT: Duration = Duration::from_secs(3);

#[derive(Default)]
pub struct ExitState {
    requested: AtomicBool,
}

impl ExitState {
    pub fn is_requested(&self) -> bool {
        self.requested.load(Ordering::SeqCst)
    }
}

pub fn request<R: Runtime>(app: &AppHandle<R>) {
    let state = app.state::<ExitState>();
    // Повторный Cmd+Q во время дозаписи ничего не ломает и не плодит таймеры.
    if state.requested.swap(true, Ordering::SeqCst) {
        return;
    }

    if let Err(e) = app.emit(EVENT_FLUSH_REQUESTED, ()) {
        eprintln!("failed to request flush, exiting right away: {e}");
        app.exit(0);
        return;
    }

    let app = app.clone();
    tauri::async_runtime::spawn(async move {
        tokio::time::sleep(FLUSH_TIMEOUT).await;
        eprintln!("frontend did not confirm flush in {FLUSH_TIMEOUT:?}, exiting");
        app.exit(0);
    });
}
