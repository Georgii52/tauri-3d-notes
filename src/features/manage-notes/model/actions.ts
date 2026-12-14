import {
  discardSaves,
  flushSave,
  isBlank,
  notesAtom,
  notesStatusAtom,
  scheduleSave,
  selectedNoteAtom,
  selectedNoteIdAtom,
  sortedNotesAtom,
} from "@/entities/note";
import { api, type Note } from "@/shared/api/backend";
import { showError } from "@/shared/lib/notify";
import { pageAtom } from "@/shared/model/page";
import { store } from "@/shared/model/store";

export async function loadNotes(): Promise<void> {
  if (store.get(notesStatusAtom).state === "loading") return;
  store.set(notesStatusAtom, { state: "loading" });

  try {
    const loaded = await api.getNotes();
    // Заметки, созданные за 2 с загрузки, уже есть локально и могут быть новее.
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

export function receiveCreatedNote(note: Note): void {
  store.set(notesAtom, (notes) =>
    notes.some((n) => n.id === note.id) ? notes : [...notes, note],
  );
  selectNote(note.id);
  store.set(pageAtom, "notes");
}

export async function createNote(): Promise<void> {
  const selected = store.get(selectedNoteAtom);
  if (selected && isBlank(selected)) return;
  try {
    receiveCreatedNote(await api.createNote());
  } catch (error: unknown) {
    showError(error, "Не удалось создать заметку");
  }
}

export function selectNote(id: string): void {
  const current = store.get(selectedNoteIdAtom);
  if (current === id) return;
  if (current !== null) void flushSave(current);
  store.set(selectedNoteIdAtom, id);
}

export function editNote(
  id: string,
  patch: Partial<Pick<Note, "title" | "body">>,
): void {
  store.set(notesAtom, (notes) =>
    notes.map((n) => (n.id === id ? { ...n, ...patch } : n)),
  );
  scheduleSave(id);
}

export async function deleteNote(id: string): Promise<void> {
  await discardSaves(id);
  try {
    await api.deleteNote(id);
  } catch (error: unknown) {
    // Заметка осталась — вернуть в очередь правки, которые мы отменили.
    scheduleSave(id);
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
