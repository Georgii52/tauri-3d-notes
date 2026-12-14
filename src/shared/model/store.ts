import { createStore } from "jotai";

// Явный стор: атомы читает и пишет не только React, но и очередь сохранений,
// обработчики событий Rust и сцена Babylon.
export const store = createStore();
export type AppStore = typeof store;
