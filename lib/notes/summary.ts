import { isToday, openTodos, recentlyDone, type Note } from "./logic";

const dateFormat = new Intl.DateTimeFormat("id-ID", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

/**
 * Plain-text daily summary for pasting into chat or a report: what was done
 * today, then what is still open in working order.
 */
export function buildSummary(notes: Note[], now = new Date()): string {
  const done = recentlyDone(notes, now).filter((t) => isToday(t.done_at!, now));
  const open = openTodos(notes);

  const lines = [`Rangkuman ${dateFormat.format(now)}`, ""];

  lines.push(`Selesai hari ini (${done.length}):`);
  if (done.length === 0) lines.push("- belum ada");
  for (const t of [...done].reverse()) {
    lines.push(`- ${t.title}${t.requester ? ` (${t.requester})` : ""}`);
  }

  lines.push("", `Masih terbuka (${open.length}):`);
  if (open.length === 0) lines.push("- tidak ada");
  for (const t of open) {
    const stepsDone = t.steps.filter((s) => s.done).length;
    const progress = t.steps.length ? `, ${stepsDone}/${t.steps.length} langkah` : "";
    lines.push(`- [${t.priority}] ${t.title}${t.requester ? ` (${t.requester})` : ""}${progress}`);
  }

  return lines.join("\n");
}
