import { useAtomValue } from "jotai";
import { NotebookPen } from "lucide-react";

import { selectedNoteAtom } from "@/entities/note";
import { NoteEditor } from "@/widgets/note-editor";
import { NoteList } from "@/widgets/note-list";

export function NotesPage() {
  const note = useAtomValue(selectedNoteAtom);

  return (
    <div className="grid h-full grid-cols-[minmax(220px,300px)_minmax(0,1fr)]">
      <NoteList />
      <section className="min-h-0">
        {note ? (
          <NoteEditor key={note.id} note={note} />
        ) : (
          <div className="grid h-full place-content-center justify-items-center gap-1.5 text-center text-muted-foreground">
            <NotebookPen className="size-10" strokeWidth={1.4} />
            <p>Выберите заметку слева или создайте новую</p>
            <p className="text-xs">Cmd/Ctrl+N или «Файл → Новая заметка»</p>
          </div>
        )}
      </section>
    </div>
  );
}
