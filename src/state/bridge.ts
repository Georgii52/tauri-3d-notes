import { api, onBackendEvent } from "../api/backend";
import { receiveCreatedNote } from "./notesActions";
import { flushAllSaves } from "./saveQueue";
import { showError } from "./toasts";

/**
 * Подписки на события Rust. Вызывается один раз при старте, вне React:
 * не зависит от того, какая страница открыта, и не дублируется StrictMode.
 */
export async function connectBackendEvents(): Promise<void> {
  await Promise.all([
    onBackendEvent("note-created", receiveCreatedNote),
    onBackendEvent("backend-error", (payload) => showError(payload)),
    onBackendEvent("flush-requested", () => void flushAndQuit()),
  ]);
}

async function flushAndQuit(): Promise<void> {
  try {
    await flushAllSaves();
  } finally {
    // Даже если какое-то сохранение упало, выходить надо: ошибка уже показана,
    // а у Rust есть таймаут на случай, если до этой строки не дойдём вовсе.
    await api.quitApp().catch((error: unknown) => showError(error, "Не удалось завершить приложение"));
  }
}
