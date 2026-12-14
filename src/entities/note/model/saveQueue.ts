import { api, type Note } from "@/shared/api/backend";
import { showError } from "@/shared/lib/notify";
import { store } from "@/shared/model/store";

import { notesAtom, saveStateAtom, type SaveState } from "./atoms";

export const SAVE_DEBOUNCE_MS = 500;

// Очередь на каждую заметку: в полёте максимум один запрос, данные читаются
// из стора по id в момент отправки — правки не могут уехать в другую заметку.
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

// Только updatedAt: title/body в сторе могут быть уже новее отправленных.
function applySaved(saved: Note): void {
  store.set(notesAtom, (notes) =>
    notes.map((n) =>
      n.id === saved.id ? { ...n, updatedAt: saved.updatedAt } : n,
    ),
  );
}

async function drain(id: string, entry: Entry): Promise<void> {
  // Пока идёт запрос, пользователь мог снова печатать: тогда ждём его таймер.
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

export function scheduleSave(id: string): void {
  const entry = entries.get(id) ?? {
    timer: null,
    inFlight: null,
    dirty: false,
  };
  entries.set(id, entry);
  entry.dirty = true;
  if (entry.timer !== null) clearTimeout(entry.timer);
  entry.timer = setTimeout(() => {
    entry.timer = null;
    void run(id);
  }, SAVE_DEBOUNCE_MS);
  if (!entry.inFlight) setSaveState(id, "pending");
}

export async function flushSave(id: string): Promise<void> {
  const entry = entries.get(id);
  if (!entry) return;
  if (entry.timer !== null) {
    clearTimeout(entry.timer);
    entry.timer = null;
  }
  await run(id);
  // Если run вернул запрос, начатый до последних правок, — дописываем их.
  if (entries.get(id)?.dirty) await run(id);
}

export async function flushAllSaves(): Promise<void> {
  await Promise.all([...entries.keys()].map(flushSave));
}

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
