import { api, type Note } from "../api/backend";
import {
  notesAtom,
  notesStatusAtom,
  pageAtom,
  selectedNoteIdAtom,
  sortedNotesAtom,
} from "./atoms";
import { discardSaves, flushSave, scheduleSave } from "./saveQueue";
import { store } from "./store";
import { showError } from "./toasts";

export async function loadNotes(): Promise<void> {
  const status = store.get(notesStatusAtom);
  if (status.state === "loading") return;
  store.set(notesStatusAtom, { state: "loading" });

  try {
    const loaded = await api.getNotes();
    // Пока шла загрузка (2 с), заметки могли создать через меню или кнопку —
    // такие уже есть локально и могут содержать несохранённый ввод. Они главнее.
    store.set(notesAtom, (local) => {
      const localIds = new Set(local.map((n) => n.id));
      return [...loaded.filter((n) => !localIds.has(n.id)), ...local];
    });
    store.set(notesStatusAtom, { state: "ready" });

    if (store.get(selectedNoteIdAtom) === null) {
      store.set(selectedNoteIdAtom, store.get(sortedNotesAtom)[0]?.id ?? null);
    }
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    store.set(notesStatusAtom, { state: "error", message });
    showError(error, "Не удалось загрузить заметки");
  }
}

/** Добавить заметку, пришедшую из Rust (кнопка или нативное меню), и открыть её. */
export function receiveCreatedNote(note: Note): void {
  store.set(notesAtom, (notes) => (notes.some((n) => n.id === note.id) ? notes : [...notes, note]));
  selectNote(note.id);
  store.set(pageAtom, "notes");
}

export async function createNote(): Promise<void> {
  try {
    receiveCreatedNote(await api.createNote());
  } catch (error: unknown) {
    showError(error, "Не удалось создать заметку");
  }
}

export function selectNote(id: string): void {
  const current = store.get(selectedNoteIdAtom);
  if (current === id) return;
  // Не ждём таймер: дописываем уходящую заметку сразу. На корректность это не
  // влияет (очередь и так привязана к id), но правки раньше оказываются на диске.
  if (current !== null) void flushSave(current);
  store.set(selectedNoteIdAtom, id);
}

export function editNote(id: string, patch: Partial<Pick<Note, "title" | "body">>): void {
  store.set(notesAtom, (notes) => notes.map((n) => (n.id === id ? { ...n, ...patch } : n)));
  scheduleSave(id);
}

export async function deleteNote(id: string): Promise<void> {
  await discardSaves(id);
  try {
    await api.deleteNote(id);
  } catch (error: unknown) {
    showError(error, "Не удалось удалить заметку");
    return;
  }

  const sorted = store.get(sortedNotesAtom);
  const index = sorted.findIndex((n) => n.id === id);
  const neighbour = sorted[index + 1] ?? sorted[index - 1] ?? null;

  store.set(notesAtom, (notes) => notes.filter((n) => n.id !== id));
  if (store.get(selectedNoteIdAtom) === id) {
    store.set(selectedNoteIdAtom, neighbour?.id ?? null);
  }
}
