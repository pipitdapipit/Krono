import { describe, expect, it } from "vitest";
import { findCategoryByName, splitCategoryPrefix, type Category } from "./categories";
import { normalizeDraft, todosFromLines } from "./plan/lines";
import { aiOutputSchema } from "./plan/schema";

const cats: Category[] = [
  { id: "11111111-1111-4111-8111-111111111111", name: "SAP", color: "sky", sort_order: 0 },
  { id: "22222222-2222-4222-8222-222222222222", name: "Reverse engineering", color: "violet", sort_order: 1 },
];

describe("findCategoryByName", () => {
  it("ignores case and spaces, and returns null for unknown names", () => {
    expect(findCategoryByName(cats, "  sap ")?.id).toBe(cats[0].id);
    expect(findCategoryByName(cats, "ERP")).toBeNull();
    expect(findCategoryByName(cats, null)).toBeNull();
  });
});

describe("splitCategoryPrefix", () => {
  it("reads [Name] and #name prefixes", () => {
    expect(splitCategoryPrefix("[reverse engineering] bongkar program Z", cats)).toEqual({
      category: cats[1],
      rest: "bongkar program Z",
    });
    expect(splitCategoryPrefix("#SAP cek ZFBCJ", cats)).toEqual({ category: cats[0], rest: "cek ZFBCJ" });
  });

  it("leaves unknown prefixes in the text", () => {
    expect(splitCategoryPrefix("[ERP] cek", cats)).toEqual({ category: null, rest: "[ERP] cek" });
    expect(splitCategoryPrefix("#hashtag lain", cats)).toEqual({ category: null, rest: "#hashtag lain" });
  });
});

describe("categories in to-dos", () => {
  it("files plain lines by prefix", () => {
    const todos = todosFromLines("- [SAP] cek ZFBCJ urgent\nbackup db", cats);
    expect(todos.map((t) => [t.title, t.priority, t.category_id])).toEqual([
      ["cek ZFBCJ urgent", "Urgent", cats[0].id],
      ["backup db", "Medium", null],
    ]);
  });

  it("maps the AI's category name to the user's own id, dropping unknown names", () => {
    const ai = aiOutputSchema.parse({
      summary: null,
      questions: [],
      todos: [
        { title: "A", priority: "High", order: 1, source_lines: [1], category: "sap" },
        { title: "B", priority: "Low", order: 2, source_lines: [2], category: "Invented" },
      ],
    });
    const draft = normalizeDraft(ai, "a\nb", cats);
    expect(draft.todos.map((t) => t.category_id)).toEqual([cats[0].id, null]);
  });
});
