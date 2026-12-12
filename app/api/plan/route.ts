import type { Category } from "@/lib/categories";
import { planNote, PlannerError } from "@/lib/plan/gemini";
import type { OpenTodo } from "@/lib/plan/prompt";
import { planRequestSchema } from "@/lib/plan/schema";
import { createSupabaseServer } from "@/lib/supabase/server";

// The AI call may take up to ~30 s (15 s timeout plus one retry); without this
// a short default function limit on the host could cut it off.
export const maxDuration = 60;

/** POST /api/plan: returns an AI draft for a note. Never writes to the database. */
export async function POST(request: Request) {
  const supabase = await createSupabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return Response.json({ error: "Belum login." }, { status: 401 });

  const body = planRequestSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Permintaan tidak valid." }, { status: 400 });
  const { note_id, revision_note, previous_draft } = body.data;

  const { data: note, error: noteError } = await supabase
    .from("notes")
    .select("id, kind, raw_text")
    .eq("id", note_id)
    .maybeSingle();
  if (noteError) return Response.json({ error: noteError.message }, { status: 500 });
  if (!note) return Response.json({ error: "Catatan tidak ditemukan." }, { status: 404 });

  const { data: open } = await supabase
    .from("todos")
    .select("title, priority")
    .is("done_at", null)
    .or(`note_id.is.null,note_id.neq.${note_id}`)
    .order("created_at", { ascending: false })
    .limit(50);

  const { data: categories } = await supabase
    .from("categories")
    .select("id, name, color, sort_order")
    .order("sort_order");

  try {
    const draft = await planNote({
      rawText: note.raw_text,
      kind: note.kind,
      openTodos: (open ?? []) as OpenTodo[],
      categories: (categories ?? []) as Category[],
      revisionNote: revision_note,
      previousDraft: previous_draft,
    });
    return Response.json({ draft });
  } catch (err) {
    const message =
      err instanceof PlannerError ? err.message : "Terjadi kesalahan saat merapikan catatan.";
    if (!(err instanceof PlannerError)) console.error("[planner]", err);
    return Response.json({ error: message }, { status: 502 });
  }
}
