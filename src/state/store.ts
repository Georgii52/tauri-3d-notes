import { createStore } from "jotai";

/**
 * Явный стор вместо стора по умолчанию: его используют и React (через Provider),
 * и код вне компонентов — очередь сохранений, обработчики событий Rust, сцена Babylon.
 */
export const store = createStore();
export type AppStore = typeof store;
