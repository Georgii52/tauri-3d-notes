/**
 * Единственное место, где фронт разговаривает с Rust.
 * Все команды и события описаны здесь типами; остальной код вызывает `api.*`
 * и `onBackendEvent`, а не `invoke`/`listen` напрямую.
 */
import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";

export interface Note {
  id: string;
  title: string;
  body: string;
  /** Unix-время в миллисекундах. */
  updatedAt: number;
}

/** То, во что Rust сериализует `AppError`. */
export interface BackendErrorPayload {
  kind: string;
  message: string;
}

export class BackendError extends Error {
  readonly kind: string;

  constructor(kind: string, message: string) {
    super(message);
    this.name = "BackendError";
    this.kind = kind;
  }
}

type NoArgs = Record<string, never>;

/** Имя команды -> аргументы и результат. Ключи аргументов в camelCase: так Tauri мапит `note_id`. */
interface Commands {
  get_notes: { args: NoArgs; result: Note[] };
  create_note: { args: NoArgs; result: Note };
  update_note: { args: { noteId: string; title: string; body: string }; result: Note };
  delete_note: { args: { noteId: string }; result: null };
  quit_app: { args: NoArgs; result: null };
}

interface Events {
  "note-created": Note;
  "backend-error": BackendErrorPayload;
  "flush-requested": null;
}

function isErrorPayload(value: unknown): value is BackendErrorPayload {
  return (
    typeof value === "object" &&
    value !== null &&
    "kind" in value &&
    "message" in value &&
    typeof value.kind === "string" &&
    typeof value.message === "string"
  );
}

export function toBackendError(error: unknown): BackendError {
  if (error instanceof BackendError) return error;
  if (isErrorPayload(error)) return new BackendError(error.kind, error.message);
  if (typeof error === "string") return new BackendError("unknown", error);
  if (error instanceof Error) return new BackendError("unknown", error.message);
  return new BackendError("unknown", String(error));
}

async function call<K extends keyof Commands>(
  command: K,
  args: Commands[K]["args"],
): Promise<Commands[K]["result"]> {
  try {
    return await invoke<Commands[K]["result"]>(command, args);
  } catch (error: unknown) {
    throw toBackendError(error);
  }
}

export const api = {
  getNotes: () => call("get_notes", {}),
  createNote: () => call("create_note", {}),
  updateNote: (noteId: string, title: string, body: string) =>
    call("update_note", { noteId, title, body }),
  deleteNote: (noteId: string) => call("delete_note", { noteId }),
  quitApp: () => call("quit_app", {}),
};

export function onBackendEvent<K extends keyof Events>(
  event: K,
  handler: (payload: Events[K]) => void,
): Promise<UnlistenFn> {
  return listen<Events[K]>(event, (e) => handler(e.payload));
}
