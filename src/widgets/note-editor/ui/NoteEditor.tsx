import { useAtomValue } from "jotai";
import { Check, CircleAlert, LoaderCircle, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import {
  formatUpdatedAt,
  isBlank,
  saveStateAtom,
  type SaveState,
} from "@/entities/note";
import { deleteNote, editNote } from "@/features/manage-notes";
import type { Note } from "@/shared/api/backend";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";

// value берётся из notesAtom, который меняется синхронно в onChange,
// а ответ сохранения трогает только updatedAt — каретка не прыгает.
export function NoteEditor({ note }: { note: Note }) {
  const saveState = useAtomValue(saveStateAtom)[note.id];
  const titleRef = useRef<HTMLInputElement>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const blankOnMount = useRef(isBlank(note));

  useEffect(() => {
    if (blankOnMount.current) titleRef.current?.focus();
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
    setDeleting(false);
    setConfirmDelete(false);
  };

  return (
    <article className="mx-auto flex h-full max-w-3xl flex-col px-9 pt-7 pb-3">
      <Input
        ref={titleRef}
        value={note.title}
        onChange={(e) => editNote(note.id, { title: e.target.value })}
        placeholder="Заголовок"
        aria-label="Заголовок заметки"
        className="h-auto rounded-none border-0 bg-transparent px-0 py-1 text-2xl font-bold shadow-none focus-visible:ring-0 md:text-2xl dark:bg-transparent"
      />
      <Textarea
        value={note.body}
        onChange={(e) => editNote(note.id, { body: e.target.value })}
        placeholder="Текст заметки…"
        aria-label="Текст заметки"
        className="mt-2 min-h-0 flex-1 resize-none rounded-none border-0 bg-transparent px-0 text-[15px] leading-relaxed shadow-none [field-sizing:fixed] focus-visible:ring-0 md:text-[15px] dark:bg-transparent"
      />
      <footer className="flex items-center justify-between gap-3 border-t pt-2.5">
        <SaveIndicator state={saveState} updatedAt={note.updatedAt} />
        <Button
          variant={confirmDelete ? "destructive" : "ghost"}
          size="sm"
          onClick={() => void onDelete()}
          disabled={deleting}
        >
          <Trash2 />
          {confirmDelete ? "Точно удалить?" : "Удалить"}
        </Button>
      </footer>
    </article>
  );
}

function SaveIndicator({
  state,
  updatedAt,
}: {
  state: SaveState | undefined;
  updatedAt: number;
}) {
  const base = "flex items-center gap-1.5 text-xs";
  if (state === "pending" || state === "saving") {
    return (
      <span className={`${base} text-amber-600`} role="status">
        <LoaderCircle className="size-3.5 animate-spin" />
        Сохраняем…
      </span>
    );
  }
  if (state === "error") {
    return (
      <span className={`${base} text-destructive`} role="status">
        <CircleAlert className="size-3.5" />
        Не сохранено — продолжите ввод, чтобы повторить
      </span>
    );
  }
  return (
    <span className={`${base} text-muted-foreground`} role="status">
      <Check className="size-3.5" />
      Сохранено · {formatUpdatedAt(updatedAt)}
    </span>
  );
}
