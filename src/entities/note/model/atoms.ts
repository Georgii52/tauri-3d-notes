import { atom } from "jotai";

import type { Note } from "@/shared/api/backend";

export type LoadStatus =
  | { state: "idle" }
  | { state: "loading" }
  | { state: "ready" }
  | { state: "error"; message: string };

export type SaveState = "pending" | "saving" | "error";

/** Локальная копия: ввод попадает сюда сразу, на диск — с debounce. */
export const notesAtom = atom<Note[]>([]);
export const notesStatusAtom = atom<LoadStatus>({ state: "idle" });
export const selectedNoteIdAtom = atom<string | null>(null);
/** Нет записи по id — заметка сохранена. */
export const saveStateAtom = atom<Record<string, SaveState>>({});

export const sortedNotesAtom = atom((get) =>
  [...get(notesAtom)].sort((a, b) => b.updatedAt - a.updatedAt),
);

export const selectedNoteAtom = atom((get) => {
  const id = get(selectedNoteIdAtom);
  return get(notesAtom).find((n) => n.id === id) ?? null;
});
