import { describe, expect, it } from "vitest";
import type { Note, Todo } from "./logic";
import { buildSummary } from "./summary";
import { todosFromLines } from "@/lib/plan/lines";

const now = new Date(2026, 11, 12, 17, 0);

function todo(over: Partial<Todo>): Todo {
  return {
    id: Math.random().toString(),
    note_id: "n",
    title: "",
    requester: null,
    priority: "Medium",
    tags: [],
    reason: null,
    approach: null,
    steps: [],
    sort_order: 0,
    category_id: null,
    done_at: null,
    created_at: now.toISOString(),
    ...over,
  };
}

describe("buildSummary", () => {
  it("lists today's done items and open items in working order", () => {
    const note: Note = {
      id: "n",
      kind: "dump",
      raw_text: "",
      summary: null,
      questions: [],
      created_at: new Date(2026, 11, 12, 8, 0).toISOString(),
      todos: [
        todo({ title: "Patch webhook", requester: "Finance", done_at: new Date(2026, 11, 12, 10, 0).toISOString() }),
        todo({ title: "Lama", done_at: new Date(2026, 11, 11, 10, 0).toISOString() }),
        todo({ title: "Report aging", priority: "High" }),
        todo({
          title: "Upload ZFBCJ",
          priority: "Urgent",
          requester: "Pak Budi",
          steps: [
            { title: "a", done: true },
            { title: "b", done: false },
          ],
        }),
      ],
    };
    expect(buildSummary([note], now)).toBe(
      [
        "Rangkuman Sabtu, 12 Desember 2026",
        "",
        "Selesai hari ini (1):",
        "- Patch webhook (Finance)",
        "",
        "Masih terbuka (2):",
        "- [Urgent] Upload ZFBCJ (Pak Budi), 1/2 langkah",
        "- [High] Report aging",
      ].join("\n"),
    );
  });

  it("says so when both lists are empty", () => {
    expect(buildSummary([], now)).toContain("- belum ada");
    expect(buildSummary([], now)).toContain("- tidak ada");
  });
});

describe("todosFromLines", () => {
  it("makes one to-do per content line and spots urgent", () => {
    const todos = todosFromLines("- backup db staging\n\n  * \n3) cek ZFBCJ, URGENT");
    expect(todos.map((t) => [t.title, t.priority])).toEqual([
      ["backup db staging", "Medium"],
      ["cek ZFBCJ, URGENT", "Urgent"],
    ]);
  });
});
