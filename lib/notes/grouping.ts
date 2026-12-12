import { type Category, type CategoryColor, sortCategories } from "@/lib/categories";
import { PRIORITIES, type Priority } from "@/lib/plan/schema";
import type { Todo } from "./logic";

export type GroupMode = "none" | "priority" | "category";
export const GROUP_MODES: GroupMode[] = ["none", "priority", "category"];

/** Filter key for to-dos without a (known) category. */
export const NO_CATEGORY = "none";

export interface TodoGroup<T> {
  key: string;
  label: string;
  priority?: Priority;
  color?: CategoryColor;
  todos: T[];
}

/** Highest priority first. */
export const PRIORITY_ORDER: Priority[] = [...PRIORITIES].reverse() as Priority[];

/** The category filter key of a to-do; unknown ids count as uncategorized. */
export function categoryKey(todo: Pick<Todo, "category_id">, categories: Category[]): string {
  return todo.category_id && categories.some((c) => c.id === todo.category_id) ? todo.category_id : NO_CATEGORY;
}

/**
 * Splits already-sorted to-dos into groups, keeping their order inside each
 * group. Empty groups are left out.
 */
export function groupTodos<T extends Pick<Todo, "priority" | "category_id">>(
  todos: T[],
  mode: GroupMode,
  categories: Category[],
): TodoGroup<T>[] {
  if (mode === "none") return [{ key: "all", label: "Semua", todos }];
  if (mode === "priority") {
    return PRIORITY_ORDER.map((p) => ({
      key: p,
      label: p,
      priority: p,
      todos: todos.filter((t) => t.priority === p),
    })).filter((g) => g.todos.length > 0);
  }
  const groups: TodoGroup<T>[] = sortCategories(categories).map((c) => ({
    key: c.id,
    label: c.name,
    color: c.color,
    todos: todos.filter((t) => t.category_id === c.id),
  }));
  groups.push({
    key: NO_CATEGORY,
    label: "Tanpa kategori",
    todos: todos.filter((t) => categoryKey(t, categories) === NO_CATEGORY),
  });
  return groups.filter((g) => g.todos.length > 0);
}

/** Empty selection means "everything". */
export function matchesFilters(
  todo: Pick<Todo, "priority" | "category_id">,
  priorities: Priority[],
  categoryKeys: string[],
  categories: Category[],
): boolean {
  if (priorities.length && !priorities.includes(todo.priority)) return false;
  if (categoryKeys.length && !categoryKeys.includes(categoryKey(todo, categories))) return false;
  return true;
}
