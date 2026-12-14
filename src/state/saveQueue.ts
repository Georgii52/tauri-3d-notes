/**
 * Автосохранение с debounce. Отдельная очередь на каждую заметку.
 *
 * Гарантии:
 * - Редактор не зависит от ответа Rust: ввод пишется в notesAtom сразу, ответ
 *   сохранения обновляет только updatedAt. Поэтому ввод во время сохранения
 *   не теряется и курсор не прыгает.
 * - Очередь привязана к id заметки, а данные для отправки читаются из стора
 *   по этому id в момент сохранения. Правки физически не могут уехать в другую
 *   заметку, как бы быстро ни переключались.
 * - Для одной заметки в полёте максимум один запрос. Если во время него
 *   были новые правки, следующий запрос уйдёт после ответа предыдущего —
 *   устаревшее сохранение никогда не перетрёт свежее.
 */
import { api, type Note } from "../api/backend";
import { notesAtom, saveStateAtom, type SaveState } from "./atoms";
import { store } from "./store";
import { showError } from "./toasts";

export const SAVE_DEBOUNCE_MS = 500;

interface Entry {
  timer: ReturnType<typeof setTimeout> | null;
  inFlight: Promise<void> | null;
  dirty: boolean;
}

const entries = new Map<string, Entry>();

function setSaveState(id: string, state: SaveState | null): void {
  store.set(saveStateAtom, (prev) => {
    if (state === null) {
      if (!(id in prev)) return prev;
      const next = { ...prev };
      delete next[id];
      return next;
    }
    return prev[id] === state ? prev : { ...prev, [id]: state };
  });
}

function entryFor(id: string): Entry {
  let entry = entries.get(id);
  if (!entry) {
    entry = { timer: null, inFlight: null, dirty: false };
    entries.set(id, entry);
  }
  return entry;
}

function applySaved(saved: Note): void {
  // Только метаданные: title/body в сторе могут быть уже новее отправленных.
  store.set(notesAtom, (notes) =>
    notes.map((n) => (n.id === saved.id ? { ...n, updatedAt: saved.updatedAt } : n)),
  );
}

async function drain(id: string, entry: Entry): Promise<void> {
  // Если во время запроса пользователь продолжил печатать, взведён новый таймер —
  // ждём его, а не шлём на каждый символ.
  while (entry.dirty && entry.timer === null) {
    entry.dirty = false;
    const note = store.get(notesAtom).find((n) => n.id === id);
    if (!note) return;

    setSaveState(id, "saving");
    try {
      applySaved(await api.updateNote(id, note.title, note.body));
    } catch (error: unknown) {
      setSaveState(id, "error");
      showError(error, "Не удалось сохранить заметку");
      return;
    }
  }
  setSaveState(id, entry.timer !== null ? "pending" : null);
}

function run(id: string): Promise<void> {
  const entry = entries.get(id);
  if (!entry) return Promise.resolve();
  if (entry.inFlight) return entry.inFlight;

  const task = drain(id, entry).finally(() => {
    entry.inFlight = null;
    if (!entry.dirty && entry.timer === null) entries.delete(id);
  });
  entry.inFlight = task;
  return task;
}

/** Отметить заметку изменённой и (пере)запустить debounce. */
export function scheduleSave(id: string): void {
  const entry = entryFor(id);
  entry.dirty = true;
  if (entry.timer !== null) clearTimeout(entry.timer);
  entry.timer = setTimeout(() => {
    entry.timer = null;
    void run(id);
  }, SAVE_DEBOUNCE_MS);
  if (!entry.inFlight) setSaveState(id, "pending");
}

/** Сохранить прямо сейчас, не дожидаясь debounce. Резолвится, когда всё записано. */
export async function flushSave(id: string): Promise<void> {
  const entry = entries.get(id);
  if (!entry) return;
  if (entry.timer !== null) {
    clearTimeout(entry.timer);
    entry.timer = null;
  }
  // Если сейчас идёт запрос, run вернёт его; его цикл подхватит dirty.
  // Второй вызов нужен на случай, если первый был запросом «до» последних правок.
  await run(id);
  if (entries.get(id)?.dirty) await run(id);
}

export async function flushAllSaves(): Promise<void> {
  await Promise.all([...entries.keys()].map((id) => flushSave(id)));
}

/** Перед удалением: отменить отложенное сохранение и дождаться текущего. */
export async function discardSaves(id: string): Promise<void> {
  const entry = entries.get(id);
  if (!entry) return;
  if (entry.timer !== null) clearTimeout(entry.timer);
  entry.timer = null;
  entry.dirty = false;
  if (entry.inFlight) await entry.inFlight;
  entries.delete(id);
  setSaveState(id, null);
}
