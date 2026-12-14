import { Provider } from "jotai";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { App } from "./App";
import { connectBackendEvents } from "./state/bridge";
import { loadNotes } from "./state/notesActions";
import { store } from "./state/store";
import { showError } from "./state/toasts";
import "./styles.css";

// Подписки и загрузка — один раз на старте приложения, а не в эффекте страницы:
// заметки грузятся, даже если пользователь сразу ушёл на сферу.
connectBackendEvents().catch((error: unknown) => showError(error, "Не удалось подписаться на события"));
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
