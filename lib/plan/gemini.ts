import "server-only";

import { GoogleGenAI } from "@google/genai";
import { normalizeDraft, numberLines } from "./lines";
import { buildUserPrompt, SYSTEM_PROMPT, type OpenTodo } from "./prompt";
import type { Category } from "@/lib/categories";
import { aiOutputSchema, aiResponseJsonSchema, type Draft } from "./schema";

const TIMEOUT_MS = 15_000;
const ATTEMPTS = 2; // first try + 1 retry

export class PlannerError extends Error {}

let client: GoogleGenAI | undefined;

const modelName = () => process.env.GEMINI_MODEL || "gemini-3.8-flash";

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new PlannerError("GEMINI_API_KEY belum diisi di server.");
  // Retries are handled here, so the SDK must not add its own.
  client ??= new GoogleGenAI({ apiKey, httpOptions: { retryOptions: { attempts: 1 } } });
  return client;
}

export interface PlanInput {
  rawText: string;
  kind: "dump" | "meeting";
  openTodos: OpenTodo[];
  categories: Category[];
  revisionNote?: string;
  previousDraft?: Draft;
}

async function attempt(ai: GoogleGenAI, input: PlanInput, numberedText: string): Promise<Draft> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await ai.models.generateContent({
      model: modelName(),
      contents: buildUserPrompt({
        numberedText,
        kind: input.kind,
        openTodos: input.openTodos,
        categories: input.categories.map((c) => c.name),
        categoryNameById: Object.fromEntries(input.categories.map((c) => [c.id, c.name])),
        revisionNote: input.revisionNote,
        previousDraft: input.previousDraft,
      }),
      config: {
        systemInstruction: SYSTEM_PROMPT,
        responseMimeType: "application/json",
        responseJsonSchema: aiResponseJsonSchema,
        temperature: 0.2,
        abortSignal: controller.signal,
      },
    });
    const text = res.text;
    if (!text) throw new PlannerError("AI tidak mengembalikan jawaban.");
    const parsed = aiOutputSchema.safeParse(JSON.parse(text));
    if (!parsed.success) throw new PlannerError("Format jawaban AI tidak valid.");
    return normalizeDraft(parsed.data, input.rawText, input.categories);
  } catch (err) {
    if (controller.signal.aborted) {
      throw new PlannerError(
        `Model ${modelName()} tidak menjawab dalam 15 detik. Coba lagi, atau pakai model yang lebih ringan lewat GEMINI_MODEL.`,
      );
    }
    const status = (err as { status?: number }).status;
    if (status === 503 || status === 429) {
      throw new PlannerError(`Model ${modelName()} sedang sibuk atau kena batas kuota (${status}). Coba lagi sebentar.`);
    }
    if (status === 404) throw new PlannerError(`Model ${modelName()} tidak ditemukan. Periksa GEMINI_MODEL.`);
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

/** Calls Gemini with a 15 s timeout and one retry. Throws PlannerError on failure. */
export async function planNote(input: PlanInput): Promise<Draft> {
  const ai = getClient();
  const { numbered } = numberLines(input.rawText);
  let lastError: unknown;
  for (let i = 0; i < ATTEMPTS; i++) {
    try {
      return await attempt(ai, input, numbered);
    } catch (err) {
      lastError = err;
      console.error(`[planner] attempt ${i + 1} failed:`, err instanceof Error ? err.message : err);
    }
  }
  throw lastError instanceof PlannerError
    ? lastError
    : new PlannerError("Gagal menghubungi AI. Teks mentah tetap tersimpan, coba lagi nanti.");
}
