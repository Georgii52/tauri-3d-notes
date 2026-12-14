import { Provider } from "jotai";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { loadNotes } from "@/features/manage-notes";
import { showError } from "@/shared/lib/notify";
import { store } from "@/shared/model/store";

import { App } from "./App";
import { connectBackendEvents } from "./bridge";
import "./styles.css";

// Один раз на старте, вне React: заметки грузятся, даже если сразу открыть сферу.
connectBackendEvents().catch((error: unknown) =>
  showError(error, "Не удалось подписаться на события"),
);
void loadNotes();

const root = document.getElementById("root");
if (!root) throw new Error("#root not found");

createRoot(root).render(
  <StrictMode>
    <Provider store={store}>
      <App />
    </Provider>
  </StrictMode>,
);
