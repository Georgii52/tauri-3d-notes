import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { api, type Note } from "@/shared/api/backend";
import { store } from "@/shared/model/store";

import { notesAtom } from "./atoms";
import { flushAllSaves, SAVE_DEBOUNCE_MS, scheduleSave } from "./saveQueue";

vi.mock("@/shared/api/backend", () => ({ api: { updateNote: vi.fn() } }));
vi.mock("@/shared/lib/notify", () => ({ showError: vi.fn() }));

const updateNote = vi.mocked(api.updateNote);

function note(id: string): Note {
  return { id, title: "", body: "", updatedAt: 0 };
}

function type(id: string, title: string): void {
  store.set(notesAtom, (notes) =>
    notes.map((n) => (n.id === id ? { ...n, title } : n)),
  );
  scheduleSave(id);
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => (resolve = r));
  return { promise, resolve };
}

beforeEach(() => {
  vi.useFakeTimers();
  updateNote.mockReset();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("saveQueue", () => {
  it("sends typing done during an in-flight save afterwards and keeps it", async () => {
    store.set(notesAtom, [note("a")]);
    const first = deferred<Note>();
    updateNote
      .mockReturnValueOnce(first.promise)
      .mockResolvedValueOnce({ ...note("a"), title: "ab", updatedAt: 2 });

    type("a", "a");
    await vi.advanceTimersByTimeAsync(SAVE_DEBOUNCE_MS);
    type("a", "ab");
    await vi.advanceTimersByTimeAsync(SAVE_DEBOUNCE_MS);
    expect(updateNote).toHaveBeenCalledTimes(1);

    first.resolve({ ...note("a"), title: "a", updatedAt: 1 });
    await vi.runAllTimersAsync();

    expect(updateNote).toHaveBeenNthCalledWith(2, "a", "ab", "");
    expect(store.get(notesAtom)[0]).toMatchObject({
      title: "ab",
      updatedAt: 2,
    });
  });

  it("never sends one note's text under another note's id", async () => {
    store.set(notesAtom, [note("a"), note("b")]);
    updateNote.mockImplementation(async (id, title) => ({
      ...note(id),
      title,
    }));

    type("a", "for a");
    type("b", "for b");
    await vi.advanceTimersByTimeAsync(SAVE_DEBOUNCE_MS);

    expect(updateNote).toHaveBeenCalledWith("a", "for a", "");
    expect(updateNote).toHaveBeenCalledWith("b", "for b", "");
    expect(updateNote).toHaveBeenCalledTimes(2);
  });

  it("flushAllSaves writes pending edits without waiting for the debounce", async () => {
    store.set(notesAtom, [note("c")]);
    updateNote.mockImplementation(async (id, title) => ({
      ...note(id),
      title,
    }));

    type("c", "closing now");
    await flushAllSaves();

    expect(updateNote).toHaveBeenCalledWith("c", "closing now", "");
  });
});
