import { describe, expect, it } from "vitest";
import { lineContent, normalizeDraft, numberLines, uncoveredLines } from "./lines";
import { aiOutputSchema } from "./schema";

const raw = [
  "- cek error upload ZFBCJ (Finance)",
  "",
  "  * ",
  "2. report jasper aging lambat",
  "cek error upload ZFBCJ lagi",
].join("\r\n");

function ai(todos: unknown[], extra: Record<string, unknown> = {}) {
  return aiOutputSchema.parse({ summary: null, questions: [], todos, ...extra });
}

const base = {
  requester: null,
  priority: "High",
  tags: ["SAP", "sap", " "],
  reason: "r",
  approach: "a",
  steps: ["satu", "satu", "dua"],
};

describe("numberLines", () => {
  it("numbers every line and marks only content lines as required", () => {
    const n = numberLines(raw);
    expect(n.required).toEqual([1, 4, 5]);
    expect(n.numbered.split("\n")[3]).toBe("4| 2. report jasper aging lambat");
  });

  it("strips list markers", () => {
    expect(lineContent("  - [ ] foo")).toBe("[ ] foo");
    expect(lineContent("[x] foo")).toBe("foo");
    expect(lineContent("3) bar")).toBe("bar");
    expect(lineContent(" * ")).toBe("");
  });
});

describe("normalizeDraft", () => {
  it("sorts by order, cleans tags and steps, drops invalid lines", () => {
    const draft = normalizeDraft(
      ai([
        { ...base, title: "Report", order: 2, source_lines: [4, 99, 2] },
        { ...base, title: "Upload", order: 1, source_lines: [5, 1, 1] },
      ]),
      raw,
    );
    expect(draft.todos.map((t) => t.title)).toEqual(["Upload", "Report"]);
    expect(draft.todos[0].source_lines).toEqual([1, 5]);
    expect(draft.todos[1].source_lines).toEqual([4]);
    expect(draft.todos[0].tags).toEqual(["sap"]);
    expect(draft.todos[0].steps).toEqual(["satu", "dua"]);
    expect(uncoveredLines(draft, raw)).toEqual([]);
  });

  it("adds a to-do for each line the AI skipped", () => {
    const draft = normalizeDraft(ai([{ ...base, title: "Upload", order: 1, source_lines: [1, 5] }]), raw);
    expect(draft.todos).toHaveLength(2);
    expect(draft.todos[1]).toMatchObject({
      title: "report jasper aging lambat",
      source_lines: [4],
      uncovered: true,
    });
    expect(uncoveredLines(draft, raw)).toEqual([]);
  });

  it("falls back on bad field values instead of failing", () => {
    const parsed = aiOutputSchema.parse({
      summary: 5,
      questions: "x",
      todos: [{ title: "A", priority: "Critical", order: "1", source_lines: [1, 4, 5] }],
    });
    const draft = normalizeDraft(parsed, raw);
    expect(draft.summary).toBeNull();
    expect(draft.questions).toEqual([]);
    expect(draft.todos[0]).toMatchObject({ priority: "Medium", steps: [], requester: null });
  });

  it("rejects output without a todos array", () => {
    expect(aiOutputSchema.safeParse({ summary: null, questions: [] }).success).toBe(false);
  });
});
