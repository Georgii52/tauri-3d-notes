const dateFormat = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

export function formatUpdatedAt(ms: number): string {
  return dateFormat.format(new Date(ms));
}

export function displayTitle(title: string): string {
  return title.trim() === "" ? "Без названия" : title;
}

export function snippet(body: string): string {
  const line = body.split("\n").find((l) => l.trim() !== "");
  return line?.trim() ?? "Нет текста";
}

export function isBlank(note: { title: string; body: string }): boolean {
  return note.title.trim() === "" && note.body.trim() === "";
}
