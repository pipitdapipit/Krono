import { describe, expect, it } from "vitest";
import { isArchived, matchesSearch, matchesTag, matchesTodo, openTodos, recentlyDone, toggleStep, toggleTodo, type Note, type Todo } from "./logic";

const now = new Date("2026-12-05T10:00:00Z");

function todo(over: Partial<Todo> = {}): Todo {
  return {
    id: "t1",
    note_id: "n1",
    title: "Cek error upload ZFBCJ",
    requester: "Finance",
    priority: "Urgent",
    tags: ["sap"],
    reason: null,
    approach: null,
    steps: [
      { title: "Minta file", done: false },
      { title: "Reproduksi", done: false },
    ],
    sort_order: 0,
    category_id: null,
    done_at: null,
    created_at: now.toISOString(),
    ...over,
  };
}

function note(todos: Todo[]): Note {
  return { id: "n1", kind: "dump", raw_text: "upload zfbcj", summary: null, questions: [], created_at: "", todos };
}

describe("toggleStep", () => {
  it("marks the to-do done only when every step is done", () => {
    const first = toggleStep(todo(), 0, now);
    expect(first.done_at).toBeNull();
    const second = toggleStep(todo({ steps: first.steps }), 1, now);
    expect(second.done_at).toBe(now.toISOString());
  });

  it("reopens a done to-do when a step is unchecked", () => {
    const t = todo({ steps: [{ title: "a", done: true }], done_at: now.toISOString() });
    expect(toggleStep(t, 0, now)).toEqual({ steps: [{ title: "a", done: false }], done_at: null });
  });
});

describe("toggleTodo", () => {
  it("checks and unchecks all steps", () => {
    const done = toggleTodo(todo(), now);
    expect(done.steps.every((s) => s.done)).toBe(true);
    expect(done.done_at).toBe(now.toISOString());
    expect(toggleTodo(todo({ ...done }), now).steps.some((s) => s.done)).toBe(false);
  });
});

describe("isArchived", () => {
  it("needs at least one to-do, all done", () => {
    expect(isArchived(note([]))).toBe(false);
    expect(isArchived(note([todo()]))).toBe(false);
    expect(isArchived(note([todo({ done_at: now.toISOString() })]))).toBe(true);
  });
});

describe("search and tags", () => {
  it("matches every word across note and to-dos", () => {
    const n = note([todo()]);
    expect(matchesSearch(n, "finance reproduksi")).toBe(true);
    expect(matchesSearch(n, "jasper")).toBe(false);
    expect(matchesTag(n, "sap")).toBe(true);
    expect(matchesTag(n, "n8n")).toBe(false);
    expect(matchesTag(n, null)).toBe(true);
  });
});

describe("openTodos and recentlyDone", () => {
  const n1: Note = {
    ...note([
      todo({ id: "a", priority: "Medium", sort_order: 0 }),
      todo({ id: "b", priority: "Urgent", sort_order: 1 }),
      todo({ id: "c", priority: "Medium", sort_order: 2, done_at: "2026-12-05T09:00:00Z" }),
    ]),
    id: "n1",
    created_at: "2026-12-04T08:00:00Z",
  };
  const n2: Note = {
    ...note([
      todo({ id: "d", priority: "Medium", sort_order: 0 }),
      todo({ id: "e", priority: "Low", sort_order: 1, done_at: "2026-12-01T09:00:00Z" }),
    ]),
    id: "n2",
    created_at: "2026-12-03T08:00:00Z",
  };

  it("orders by priority, then older note, then AI order", () => {
    expect(openTodos([n1, n2]).map((t) => t.id)).toEqual(["b", "d", "a"]);
  });

  it("keeps only to-dos done since yesterday", () => {
    expect(recentlyDone([n1, n2], now).map((t) => t.id)).toEqual(["c"]);
  });

  it("filters a to-do by text and tag", () => {
    expect(matchesTodo(todo(), "reproduksi", "sap")).toBe(true);
    expect(matchesTodo(todo(), "", "n8n")).toBe(false);
  });
});
