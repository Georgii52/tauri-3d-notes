import { useAtomValue } from "jotai";
import { Check, CircleAlert, LoaderCircle, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import type { Note } from "../api/backend";
import { saveStateAtom } from "../state/atoms";
import { deleteNote, editNote } from "../state/notesActions";
import { formatUpdatedAt } from "./format";

interface Props {
  note: Note;
}

/**
 * Поля контролируемые, но значение берётся из notesAtom, который обновляется
 * синхронно в onChange. Ответ сохранения меняет только updatedAt, поэтому
 * value никогда не «откатывается» к отправленному и каретка остаётся на месте.
 */
export function NoteEditor({ note }: Props) {
  const saveState = useAtomValue(saveStateAtom)[note.id];
  const titleRef = useRef<HTMLInputElement>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Новая пустая заметка — сразу ставим фокус в заголовок.
  const isBlankOnMount = useRef(note.title === "" && note.body === "");
  useEffect(() => {
    if (isBlankOnMount.current) titleRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!confirmDelete) return;
    const timer = setTimeout(() => setConfirmDelete(false), 3000);
    return () => clearTimeout(timer);
  }, [confirmDelete]);

  const onDelete = async () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setDeleting(true);
    await deleteNote(note.id);
    // Если удаление прошло, компонент уже размонтирован; если нет — вернём кнопку.
    setDeleting(false);
    setConfirmDelete(false);
  };

  return (
    <article className="editor">
      <input
        ref={titleRef}
        className="editor__title"
        placeholder="Заголовок"
        value={note.title}
        onChange={(e) => editNote(note.id, { title: e.target.value })}
        aria-label="Заголовок заметки"
      />
      <textarea
        className="editor__body"
        placeholder="Текст заметки…"
        value={note.body}
        onChange={(e) => editNote(note.id, { body: e.target.value })}
        aria-label="Текст заметки"
      />
      <footer className="editor__footer">
        <SaveIndicator state={saveState} updatedAt={note.updatedAt} />
        <button
          type="button"
          className={confirmDelete ? "btn btn--danger" : "btn btn--ghost"}
          onClick={() => void onDelete()}
          disabled={deleting}
        >
          <Trash2 size={15} aria-hidden />
          {confirmDelete ? "Точно удалить?" : "Удалить"}
        </button>
      </footer>
    </article>
  );
}

function SaveIndicator({ state, updatedAt }: { state: string | undefined; updatedAt: number }) {
  if (state === "pending" || state === "saving") {
    return (
      <span className="save save--busy" role="status">
        <LoaderCircle size={14} className="spin" aria-hidden />
        Сохраняем…
      </span>
    );
  }
  if (state === "error") {
    return (
      <span className="save save--error" role="status">
        <CircleAlert size={14} aria-hidden />
        Не сохранено — продолжите ввод, чтобы повторить
      </span>
    );
  }
  return (
    <span className="save" role="status">
      <Check size={14} aria-hidden />
      Сохранено · {formatUpdatedAt(updatedAt)}
    </span>
  );
}
