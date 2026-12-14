import { useAtomValue } from "jotai";
import { Plus, RotateCw } from "lucide-react";
import { cn } from "cn";

import {
  displayTitle,
  formatUpdatedAt,
  notesStatusAtom,
  saveStateAtom,
  selectedNoteIdAtom,
  snippet,
  sortedNotesAtom,
} from "@/entities/note";
import { createNote, loadNotes, selectNote } from "@/features/manage-notes";
import { Button } from "@/shared/ui/button";
import { ScrollArea } from "@/shared/ui/scroll-area";
import { Skeleton } from "@/shared/ui/skeleton";

export function NoteList() {
  const notes = useAtomValue(sortedNotesAtom);
  const status = useAtomValue(notesStatusAtom);
  const selectedId = useAtomValue(selectedNoteIdAtom);
  const saveState = useAtomValue(saveStateAtom);

  return (
    <aside className="flex min-h-0 flex-col border-r bg-muted/40">
      <div className="flex items-center justify-between px-3 py-3">
        <h1 className="text-base font-semibold">Заметки</h1>
        <Button size="sm" onClick={() => void createNote()}>
          <Plus />
          Новая
        </Button>
      </div>

      <ScrollArea className="min-h-0 flex-1">
        <ul
          className="flex flex-col gap-0.5 px-2 pb-3"
          aria-busy={status.state === "loading"}
        >
          {notes.map((note) => {
            const state = saveState[note.id];
            return (
              <li key={note.id}>
                <button
                  type="button"
                  onClick={() => selectNote(note.id)}
                  className={cn(
                    "grid w-full gap-0.5 rounded-md px-2.5 py-2 text-left transition-colors hover:bg-accent",
                    note.id === selectedId && "bg-accent",
                  )}
                >
                  <span className="flex items-center gap-1.5 truncate font-medium">
                    <span className="truncate">{displayTitle(note.title)}</span>
                    {state && (
                      <span
                        className={cn(
                          "size-1.5 shrink-0 rounded-full",
                          state === "error" ? "bg-destructive" : "bg-amber-500",
                        )}
                        title="Есть несохранённые правки"
                      />
                    )}
                  </span>
                  <span className="truncate text-xs text-muted-foreground">
                    {snippet(note.body)}
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    {formatUpdatedAt(note.updatedAt)}
                  </span>
                </button>
              </li>
            );
          })}

          {status.state === "loading" &&
            [0, 1, 2].map((i) => (
              <li key={i} className="grid gap-1.5 px-2.5 py-2.5" aria-hidden>
                <Skeleton className="h-3.5 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </li>
            ))}
        </ul>
      </ScrollArea>

      {status.state === "error" && (
        <div className="grid gap-2 px-4 pb-4 text-sm">
          <p className="text-destructive">{status.message}</p>
          <Button variant="outline" size="sm" onClick={() => void loadNotes()}>
            <RotateCw />
            Повторить
          </Button>
        </div>
      )}

      {status.state === "ready" && notes.length === 0 && (
        <p className="px-4 pb-4 text-sm text-muted-foreground">
          Пока ни одной заметки
        </p>
      )}
    </aside>
  );
}
