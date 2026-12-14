import { useAtom, useAtomValue } from "jotai";
import { Globe, LoaderCircle, NotebookPen } from "lucide-react";
import { lazy, Suspense } from "react";

import { notesStatusAtom } from "@/entities/note";
import { NotesPage } from "@/pages/notes";
import { isPage, pageAtom } from "@/shared/model/page";
import { Toaster } from "@/shared/ui/sonner";
import { Tabs, TabsList, TabsTrigger } from "@/shared/ui/tabs";

// Babylon весит ~1 МБ: грузим только при первом заходе на сферу.
const SpherePage = lazy(() =>
  import("@/pages/sphere").then((m) => ({ default: m.SpherePage })),
);

export function App() {
  const [page, setPage] = useAtom(pageAtom);
  const status = useAtomValue(notesStatusAtom);

  return (
    <div className="grid h-full grid-rows-[auto_minmax(0,1fr)]">
      <header className="flex items-center gap-4 border-b px-4 py-2">
        <Tabs value={page} onValueChange={(v) => isPage(v) && setPage(v)}>
          <TabsList>
            <TabsTrigger value="notes">
              <NotebookPen />
              Заметки
            </TabsTrigger>
            <TabsTrigger value="sphere">
              <Globe />
              3D-сфера
            </TabsTrigger>
          </TabsList>
        </Tabs>
        {status.state === "loading" && (
          <span
            className="ml-auto flex items-center gap-1.5 text-sm text-muted-foreground"
            role="status"
          >
            <LoaderCircle className="size-3.5 animate-spin" />
            Загружаем заметки…
          </span>
        )}
      </header>

      {/* Сфера именно размонтируется — так освобождаются Engine и Scene. */}
      <main className="min-h-0 overflow-hidden">
        <Suspense fallback={null}>
          {page === "notes" ? <NotesPage /> : <SpherePage />}
        </Suspense>
      </main>

      <Toaster position="bottom-right" />
    </div>
  );
}
