import type { Priority } from "@/lib/plan/schema";

export interface Step {
  title: string;
  done: boolean;
}

export interface Todo {
  id: string;
  note_id: string | null;
  title: string;
  requester: string | null;
  priority: Priority;
  tags: string[];
  reason: string | null;
  approach: string | null;
  steps: Step[];
  sort_order: number;
  category_id: string | null;
  done_at: string | null;
  created_at: string;
}

export interface Note {
  id: string;
  kind: "dump" | "meeting";
  raw_text: string;
  summary: string | null;
  questions: string[];
  created_at: string;
  todos: Todo[];
}

/** A note is archived once it has to-dos and every one of them is done. */
export function isArchived(note: Pick<Note, "todos">): boolean {
  return note.todos.length > 0 && note.todos.every((t) => t.done_at !== null);
}

export type TodoPatch = Pick<Todo, "steps" | "done_at">;

/** Toggles one step; the to-do is done exactly when all its steps are done. */
export function toggleStep(todo: Todo, index: number, now = new Date()): TodoPatch {
  const steps = todo.steps.map((s, i) => (i === index ? { ...s, done: !s.done } : s));
  const allDone = steps.length > 0 && steps.every((s) => s.done);
  return {
    steps,
    done_at: allDone ? (todo.done_at ?? now.toISOString()) : null,
  };
}

/** Toggles the whole to-do, checking or unchecking all of its steps. */
export function toggleTodo(todo: Todo, now = new Date()): TodoPatch {
  const done = todo.done_at === null;
  return {
    steps: todo.steps.map((s) => ({ ...s, done })),
    done_at: done ? now.toISOString() : null,
  };
}

export function matchesSearch(note: Note, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const haystack = [
    note.raw_text,
    note.summary ?? "",
    ...note.questions,
    ...note.todos.flatMap((t) => [
      t.title,
      t.requester ?? "",
      t.reason ?? "",
      t.approach ?? "",
      ...t.tags,
      ...t.steps.map((s) => s.title),
    ]),
  ]
    .join("\n")
    .toLowerCase();
  return q.split(/\s+/).every((word) => haystack.includes(word));
}

export function matchesTag(note: Note, tag: string | null): boolean {
  return !tag || note.todos.some((t) => t.tags.includes(tag));
}

export function collectTags(notes: Note[]): string[] {
  return [...new Set(notes.flatMap((n) => n.todos.flatMap((t) => t.tags)))].sort();
}

export function sortTodos(todos: Todo[]): Todo[] {
  return [...todos].sort(
    (a, b) => a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at),
  );
}

const PRIORITY_RANK: Record<Priority, number> = { Urgent: 0, High: 1, Medium: 2, Low: 3 };

export interface TodoWithNote extends Todo {
  note: Pick<Note, "id" | "created_at" | "raw_text">;
}

function withNotes(notes: Note[]): TodoWithNote[] {
  return notes.flatMap((n) =>
    n.todos.map((t) => ({ ...t, note: { id: n.id, created_at: n.created_at, raw_text: n.raw_text } })),
  );
}

/**
 * Open to-dos across all notes, in working order: priority first, then older
 * notes before newer ones, then the order the AI gave inside each note.
 */
export function openTodos(notes: Note[]): TodoWithNote[] {
  return withNotes(notes)
    .filter((t) => t.done_at === null)
    .sort(
      (a, b) =>
        PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] ||
        a.note.created_at.localeCompare(b.note.created_at) ||
        a.sort_order - b.sort_order,
    );
}

/** To-dos finished today or yesterday (local time), newest first. */
export function recentlyDone(notes: Note[], now = new Date()): TodoWithNote[] {
  const since = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1).getTime();
  return withNotes(notes)
    .filter((t) => t.done_at !== null && new Date(t.done_at).getTime() >= since)
    .sort((a, b) => b.done_at!.localeCompare(a.done_at!));
}

export function isToday(iso: string, now = new Date()): boolean {
  const d = new Date(iso);
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
}

export function matchesTodo(todo: Todo, query: string, tag: string | null): boolean {
  if (tag && !todo.tags.includes(tag)) return false;
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const haystack = [
    todo.title,
    todo.requester ?? "",
    todo.reason ?? "",
    todo.approach ?? "",
    ...todo.tags,
    ...todo.steps.map((s) => s.title),
  ]
    .join("\n")
    .toLowerCase();
  return q.split(/\s+/).every((word) => haystack.includes(word));
}
