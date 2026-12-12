import { findCategoryByName, splitCategoryPrefix, type Category } from "@/lib/categories";
import type { AiOutput, Draft, DraftTodo } from "./schema";

const BULLET = /^\s*(?:[-*•·>]+|\d+[.)]|\[[ xX]?\])\s*/;

/** Text of a line without list markers; empty when the line carries no content. */
export function lineContent(line: string): string {
  return line.replace(BULLET, "").trim();
}

export interface NumberedText {
  /** Raw text with "N| " prefixed to every line, for the prompt. */
  numbered: string;
  /** 1-based numbers of the lines that carry content and must be covered. */
  required: number[];
  lines: string[];
}

export function numberLines(raw: string): NumberedText {
  const lines = raw.replace(/\r\n?/g, "\n").split("\n");
  const required: number[] = [];
  const numbered = lines
    .map((line, i) => {
      if (lineContent(line)) required.push(i + 1);
      return `${i + 1}| ${line}`;
    })
    .join("\n");
  return { numbered, required, lines };
}

function cleanList(items: string[]): string[] {
  const out: string[] = [];
  for (const item of items) {
    const v = item.trim();
    if (v && !out.includes(v)) out.push(v);
  }
  return out;
}

/**
 * Turns validated AI output into a preview draft: sorts by order, drops line
 * numbers that do not exist, and adds a to-do for every content line the AI
 * left out, so no input item is ever lost.
 */
export function normalizeDraft(ai: AiOutput, raw: string, categories: Category[] = []): Draft {
  const { required, lines } = numberLines(raw);
  const valid = new Set(required);

  const todos: DraftTodo[] = [...ai.todos]
    .map((t, i) => ({ t, i }))
    .sort((a, b) => a.t.order - b.t.order || a.i - b.i)
    .map(({ t }) => ({
      title: t.title.trim(),
      requester: t.requester?.trim() || null,
      priority: t.priority,
      tags: cleanList(t.tags.map((tag) => tag.toLowerCase())),
      reason: t.reason.trim(),
      approach: t.approach.trim(),
      steps: cleanList(t.steps),
      source_lines: [...new Set(t.source_lines.filter((n) => valid.has(n)))].sort(
        (a, b) => a - b,
      ),
      // The AI answers with a name; only the user's own categories are kept.
      category_id: findCategoryByName(categories, t.category)?.id ?? null,
    }));

  const covered = new Set(todos.flatMap((t) => t.source_lines));
  for (const n of required) {
    if (covered.has(n)) continue;
    const { category, rest: text } = splitCategoryPrefix(lineContent(lines[n - 1]), categories);
    todos.push({
      title: text.length > 200 ? `${text.slice(0, 197)}...` : text,
      requester: null,
      priority: "Medium",
      tags: [],
      reason: "Baris ini tidak tercakup oleh AI, ditambahkan otomatis agar tidak hilang.",
      approach: "",
      steps: [],
      source_lines: [n],
      category_id: category?.id ?? null,
      uncovered: true,
    });
  }

  return {
    summary: ai.summary?.trim() || null,
    questions: cleanList(ai.questions),
    todos,
  };
}

/** Line numbers that are not referenced by any to-do of the draft. */
export function uncoveredLines(draft: Draft, raw: string): number[] {
  const covered = new Set(draft.todos.flatMap((t) => t.source_lines));
  return numberLines(raw).required.filter((n) => !covered.has(n));
}

/** A to-do built straight from one line, for saving without the AI. */
export interface PlainTodo {
  title: string;
  requester: null;
  priority: "Urgent" | "Medium";
  tags: string[];
  reason: string;
  approach: string;
  steps: string[];
  category_id: string | null;
}

/**
 * One to-do per content line, in the order written. A line that says
 * "urgent" becomes Urgent; everything else is Medium. A "[SAP]" or "#sap"
 * prefix naming one of the user's categories files the to-do there.
 */
export function todosFromLines(raw: string, categories: Category[] = []): PlainTodo[] {
  const { required, lines } = numberLines(raw);
  return required.map((n) => {
    const { category, rest: text } = splitCategoryPrefix(lineContent(lines[n - 1]), categories);
    return {
      title: text.length > 500 ? `${text.slice(0, 497)}...` : text,
      requester: null,
      priority: /\burgent\b/i.test(text) ? "Urgent" : "Medium",
      tags: [],
      reason: "",
      approach: "",
      steps: [],
      category_id: category?.id ?? null,
    };
  });
}
