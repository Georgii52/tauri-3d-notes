import { atom } from "jotai";
import type { Note } from "../api/backend";

// ---------- навигация ----------

export type Page = "notes" | "sphere";
export const pageAtom = atom<Page>("notes");

// ---------- заметки ----------

export type LoadStatus =
  | { state: "idle" }
  | { state: "loading" }
  | { state: "ready" }
  | { state: "error"; message: string };

/** Локальная копия заметок. Правки пользователя попадают сюда сразу, на диск — с debounce. */
export const notesAtom = atom<Note[]>([]);
export const notesStatusAtom = atom<LoadStatus>({ state: "idle" });

/** Живёт вне компонента страницы, поэтому при возврате на «Заметки» открыта та же заметка. */
export const selectedNoteIdAtom = atom<string | null>(null);

export const sortedNotesAtom = atom((get) =>
  [...get(notesAtom)].sort((a, b) => b.updatedAt - a.updatedAt),
);

export const selectedNoteAtom = atom((get) => {
  const id = get(selectedNoteIdAtom);
  if (id === null) return null;
  return get(notesAtom).find((n) => n.id === id) ?? null;
});

export type SaveState = "pending" | "saving" | "error";
/** Состояние автосохранения по id заметки. Нет записи — всё сохранено. */
export const saveStateAtom = atom<Record<string, SaveState>>({});

// ---------- уведомления об ошибках ----------

export interface Toast {
  id: number;
  message: string;
}
export const toastsAtom = atom<Toast[]>([]);

// ---------- сфера ----------

export const sphereColorAtom = atom("#5b7cfa");
export const sphereSizeAtom = atom(1.6);
export const sphereAutoRotateAtom = atom(true);
