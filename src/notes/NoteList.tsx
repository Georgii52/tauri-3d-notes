import { useAtomValue } from "jotai";
import { Plus, RotateCw } from "lucide-react";

import { notesStatusAtom, saveStateAtom, selectedNoteIdAtom, sortedNotesAtom } from "../state/atoms";
import { createNote, loadNotes, selectNote } from "../state/notesActions";
import { displayTitle, formatUpdatedAt, snippet } from "./format";

export function NoteList() {
  const notes = useAtomValue(sortedNotesAtom);
  const status = useAtomValue(notesStatusAtom);
  const selectedId = useAtomValue(selectedNoteIdAtom);
  const saveState = useAtomValue(saveStateAtom);

  return (
    <aside className="sidebar">
      <div className="sidebar__head">
        <h1 className="sidebar__title">Заметки</h1>
        <button type="button" className="btn btn--primary" onClick={() => void createNote()}>
          <Plus size={16} aria-hidden />
          Новая
        </button>
      </div>

      <ul className="note-list" aria-busy={status.state === "loading"}>
        {notes.map((note) => {
          const state = saveState[note.id];
          return (
            <li key={note.id}>
              <button
                type="button"
                className={note.id === selectedId ? "note-item note-item--active" : "note-item"}
                onClick={() => selectNote(note.id)}
              >
                <span className="note-item__title">
                  {displayTitle(note.title)}
                  {state && <span className={`dot dot--${state}`} title="Есть несохранённые правки" />}
                </span>
                <span className="note-item__snippet">{snippet(note.body)}</span>
                <span className="note-item__date">{formatUpdatedAt(note.updatedAt)}</span>
              </button>
            </li>
          );
        })}

        {status.state === "loading" &&
          [0, 1, 2].map((i) => (
            <li key={`skeleton-${i}`} className="note-skeleton" aria-hidden>
              <span />
              <span />
            </li>
          ))}
      </ul>

      {status.state === "error" && (
        <div className="sidebar__error">
          <p>{status.message}</p>
          <button type="button" className="btn" onClick={() => void loadNotes()}>
            <RotateCw size={14} aria-hidden />
            Повторить
          </button>
        </div>
      )}

      {status.state === "ready" && notes.length === 0 && (
        <p className="sidebar__empty">Пока ни одной заметки</p>
      )}
    </aside>
  );
}
