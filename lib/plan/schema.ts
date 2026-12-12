import { z } from "zod";

export const PRIORITIES = ["Low", "Medium", "High", "Urgent"] as const;
export type Priority = (typeof PRIORITIES)[number];

/** Raw AI output, as defined in PRD section 8. */
export const aiTodoSchema = z.object({
  title: z.string().trim().min(1),
  requester: z.string().trim().min(1).nullable().catch(null),
  priority: z.enum(PRIORITIES).catch("Medium"),
  tags: z.array(z.string()).catch([]),
  reason: z.string().catch(""),
  approach: z.string().catch(""),
  steps: z.array(z.string()).catch([]),
  order: z.number().catch(0),
  source_lines: z.array(z.number().int()).catch([]),
  category: z.string().nullable().catch(null).default(null),
});

export const aiOutputSchema = z.object({
  summary: z.string().nullable().catch(null),
  questions: z.array(z.string()).catch([]),
  todos: z.array(aiTodoSchema),
});

export type AiOutput = z.infer<typeof aiOutputSchema>;

/** A draft to-do as shown and edited in the preview. */
export const draftTodoSchema = z.object({
  title: z.string().trim().min(1).max(500),
  requester: z.string().trim().max(200).nullable(),
  priority: z.enum(PRIORITIES),
  tags: z.array(z.string().trim().min(1).max(50)).max(20),
  reason: z.string().max(2000),
  approach: z.string().max(4000),
  steps: z.array(z.string().trim().min(1).max(500)).max(30),
  source_lines: z.array(z.number().int().positive()),
  category_id: z.uuid().nullable().default(null),
  /** True when the server added this to-do because the AI skipped a line. */
  uncovered: z.boolean().optional(),
});

export const draftSchema = z.object({
  summary: z.string().nullable(),
  questions: z.array(z.string()),
  todos: z.array(draftTodoSchema),
});

export type DraftTodo = z.infer<typeof draftTodoSchema>;
export type Draft = z.infer<typeof draftSchema>;

/** Request body of POST /api/plan. */
export const planRequestSchema = z.object({
  note_id: z.uuid(),
  revision_note: z.string().trim().max(2000).optional(),
  previous_draft: draftSchema.optional(),
});

export type PlanRequest = z.infer<typeof planRequestSchema>;

/** JSON Schema handed to Gemini structured output (mirrors aiOutputSchema). */
export const aiResponseJsonSchema = {
  type: "object",
  properties: {
    summary: { type: ["string", "null"], description: "Notulen; null kecuali kind = meeting" },
    questions: { type: "array", items: { type: "string" } },
    todos: {
      type: "array",
      items: {
        type: "object",
        properties: {
          title: { type: "string" },
          requester: { type: ["string", "null"] },
          priority: { type: "string", enum: [...PRIORITIES] },
          tags: { type: "array", items: { type: "string" } },
          reason: { type: "string" },
          approach: { type: "string" },
          steps: { type: "array", items: { type: "string" } },
          order: { type: "integer" },
          source_lines: { type: "array", items: { type: "integer" } },
          category: { type: ["string", "null"], description: "Salah satu nama kategori yang diberikan, atau null" },
        },
        required: [
          "title",
          "requester",
          "priority",
          "tags",
          "reason",
          "approach",
          "steps",
          "order",
          "source_lines",
          "category",
        ],
      },
    },
  },
  required: ["summary", "questions", "todos"],
} as const;
