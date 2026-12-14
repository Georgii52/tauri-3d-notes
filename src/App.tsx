import { useAtom, useAtomValue } from "jotai";
import { Globe, LoaderCircle, NotebookPen } from "lucide-react";
import { lazy, Suspense } from "react";

import { NotesPage } from "./notes/NotesPage";
import { Toasts } from "./components/Toasts";
import { notesStatusAtom, pageAtom, type Page } from "./state/atoms";

// Babylon весит ~1 МБ: грузим его только при первом заходе на сферу.
const SpherePage = lazy(() => import("./sphere/SpherePage").then((m) => ({ default: m.SpherePage })));

const TABS: { page: Page; label: string; icon: typeof Globe }[] = [
  { page: "notes", label: "Заметки", icon: NotebookPen },
  { page: "sphere", label: "3D-сфера", icon: Globe },
];

export function App() {
  const [page, setPage] = useAtom(pageAtom);
  const status = useAtomValue(notesStatusAtom);

  return (
    <div className="app">
      <header className="topbar">
        <nav className="tabs" aria-label="Страницы">
          {TABS.map(({ page: p, label, icon: Icon }) => (
            <button
              key={p}
              type="button"
              className={p === page ? "tab tab--active" : "tab"}
              aria-current={p === page ? "page" : undefined}
              onClick={() => setPage(p)}
            >
              <Icon size={16} aria-hidden />
              {label}
            </button>
          ))}
        </nav>
        {status.state === "loading" && (
          <span className="topbar__status" role="status">
            <LoaderCircle size={14} className="spin" aria-hidden />
            Загружаем заметки…
          </span>
        )}
      </header>

      {/* Страница сферы именно размонтируется: так Engine и Scene освобождаются. */}
      <main className="content">
        <Suspense fallback={<div className="empty">Загружаем 3D…</div>}>
          {page === "notes" ? <NotesPage /> : <SpherePage />}
        </Suspense>
      </main>

      <Toasts />
    </div>
  );
}
