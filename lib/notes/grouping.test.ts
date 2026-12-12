import { describe, expect, it } from "vitest";
import type { Category } from "@/lib/categories";
import { groupTodos, matchesFilters, NO_CATEGORY } from "./grouping";

const cats: Category[] = [
  { id: "b", name: "ERP", color: "indigo", sort_order: 1 },
  { id: "a", name: "SAP", color: "sky", sort_order: 0 },
];

const todos = [
  { id: 1, priority: "Medium" as const, category_id: "b" },
  { id: 2, priority: "Urgent" as const, category_id: null },
  { id: 3, priority: "Medium" as const, category_id: "a" },
  { id: 4, priority: "Low" as const, category_id: "gone" },
];

describe("groupTodos", () => {
  it("groups by priority, highest first, skipping empty ones", () => {
    const g = groupTodos(todos, "priority", cats);
    expect(g.map((x) => x.key)).toEqual(["Urgent", "Medium", "Low"]);
    expect(g[1].todos.map((t) => t.id)).toEqual([1, 3]);
  });

  it("groups by category in the user's order, unknown ids as uncategorized", () => {
    const g = groupTodos(todos, "category", cats);
    expect(g.map((x) => x.label)).toEqual(["SAP", "ERP", "Tanpa kategori"]);
    expect(g[2].todos.map((t) => t.id)).toEqual([2, 4]);
  });

  it("keeps one group when not grouping", () => {
    expect(groupTodos(todos, "none", cats)[0].todos).toHaveLength(4);
  });
});

describe("matchesFilters", () => {
  it("treats empty selections as everything", () => {
    expect(todos.every((t) => matchesFilters(t, [], [], cats))).toBe(true);
  });

  it("combines priority and category filters", () => {
    const hit = todos.filter((t) => matchesFilters(t, ["Medium", "Low"], ["a", NO_CATEGORY], cats));
    expect(hit.map((t) => t.id)).toEqual([3, 4]);
  });
});
