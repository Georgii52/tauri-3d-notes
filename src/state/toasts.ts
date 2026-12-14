import { toBackendError } from "../api/backend";
import { toastsAtom } from "./atoms";
import { store } from "./store";

const TOAST_TTL_MS = 7000;
let nextId = 1;

export function dismissToast(id: number): void {
  store.set(toastsAtom, (list) => list.filter((t) => t.id !== id));
}

export function showError(error: unknown, context?: string): void {
  const message = toBackendError(error).message;
  const id = nextId++;
  store.set(toastsAtom, (list) => [
    ...list.slice(-3),
    { id, message: context ? `${context}: ${message}` : message },
  ]);
  setTimeout(() => dismissToast(id), TOAST_TTL_MS);
}
