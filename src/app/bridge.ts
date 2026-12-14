import { flushAllSaves } from "@/entities/note";
import { receiveCreatedNote } from "@/features/manage-notes";
import { api, onBackendEvent } from "@/shared/api/backend";
import { showError } from "@/shared/lib/notify";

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
    // Выходим даже после ошибки сохранения: она уже показана, а у Rust есть таймаут.
    await api
      .quitApp()
      .catch((error: unknown) =>
        showError(error, "Не удалось завершить приложение"),
      );
  }
}
