import { atom } from "jotai";

export type Page = "notes" | "sphere";

export const pageAtom = atom<Page>("notes");

export function isPage(value: string): value is Page {
  return value === "notes" || value === "sphere";
}
