import { useAtomValue } from "jotai";
import { NotebookPen } from "lucide-react";

import { selectedNoteAtom } from "../state/atoms";
import { NoteEditor } from "./NoteEditor";
import { NoteList } from "./NoteList";

export function NotesPage() {
  const note = useAtomValue(selectedNoteAtom);

  return (
    <div className="notes">
      <NoteList />
      <section className="editor-pane">
        {note ? (
          // key: при смене заметки поля ввода монтируются заново, без «хвостов» прошлой.
          <NoteEditor key={note.id} note={note} />
        ) : (
          <div className="empty">
            <NotebookPen size={40} strokeWidth={1.4} aria-hidden />
            <p>Выберите заметку слева или создайте новую</p>
            <p className="empty__hint">Cmd/Ctrl+N или меню «Файл → Новая заметка»</p>
          </div>
        )}
      </section>
    </div>
  );
}
