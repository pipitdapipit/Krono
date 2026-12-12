export const CATEGORY_COLORS = [
  "slate",
  "red",
  "orange",
  "amber",
  "green",
  "teal",
  "sky",
  "indigo",
  "violet",
  "pink",
] as const;

export type CategoryColor = (typeof CATEGORY_COLORS)[number];

export interface Category {
  id: string;
  name: string;
  color: CategoryColor;
  sort_order: number;
}

/** Hex value per colour name, tuned for the dark UI. */
export const COLOR_HEX: Record<CategoryColor, string> = {
  slate: "#8b93a8",
  red: "#f87171",
  orange: "#fb923c",
  amber: "#f5b74e",
  green: "#4ade80",
  teal: "#2dd4bf",
  sky: "#60a5fa",
  indigo: "#818cf8",
  violet: "#a78bfa",
  pink: "#f472b6",
};

const norm = (s: string) => s.trim().toLowerCase();

/** Finds a category by name, ignoring case and surrounding spaces. */
export function findCategoryByName(categories: Category[], name: string | null | undefined): Category | null {
  if (!name) return null;
  const n = norm(name);
  return categories.find((c) => norm(c.name) === n) ?? null;
}

/**
 * Reads a category written at the start of a line, as "[SAP] text" or
 * "#sap text". Returns the matched category and the text without the prefix;
 * an unknown name leaves the line untouched.
 */
export function splitCategoryPrefix(
  text: string,
  categories: Category[],
): { category: Category | null; rest: string } {
  const bracket = text.match(/^\[([^\]]{1,40})\]\s*(.*)$/);
  if (bracket) {
    const category = findCategoryByName(categories, bracket[1]);
    if (category) return { category, rest: bracket[2].trim() || text };
  }
  const hash = text.match(/^#(\S{1,40})\s+(.*)$/);
  if (hash) {
    const category = findCategoryByName(categories, hash[1]);
    if (category) return { category, rest: hash[2].trim() };
  }
  return { category: null, rest: text };
}

export function sortCategories(categories: Category[]): Category[] {
  return [...categories].sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name));
}
