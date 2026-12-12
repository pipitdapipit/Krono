"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { emit, NOTES_CHANGED } from "@/lib/events";
import type { Category } from "@/lib/categories";
import { useCategories } from "@/lib/notes/useCategories";
import { numberLines, uncoveredLines } from "@/lib/plan/lines";
import { draftSchema, PRIORITIES, type Draft, type DraftTodo, type Priority } from "@/lib/plan/schema";
import { getSupabase } from "@/lib/supabase/client";
import { CategorySelect, LineRefs, PriorityMark } from "./ui";

interface EditTodo extends DraftTodo {
  key: string;
  tagsText: string;
}

interface EditDraft {
  summary: string | null;
  questions: string[];
  todos: EditTodo[];
}

interface NoteInfo {
  raw_text: string;
  kind: "dump" | "meeting";
  todoCount: number;
}

let keySeq = 0;
const nextKey = () => `t${++keySeq}`;

function toEdit(draft: Draft): EditDraft {
  return {
    summary: draft.summary,
    questions: draft.questions,
    todos: draft.todos.map((t) => ({ ...t, key: nextKey(), tagsText: t.tags.join(", ") })),
  };
}

function fromEdit(edit: EditDraft): Draft {
  return {
    summary: edit.summary?.trim() || null,
    questions: edit.questions.map((q) => q.trim()).filter(Boolean),
    todos: edit.todos.map((t) => ({
      priority: t.priority,
      reason: t.reason,
      approach: t.approach,
      source_lines: t.source_lines,
      category_id: t.category_id,
      ...(t.uncovered ? { uncovered: true } : {}),
      title: t.title.trim(),
      requester: t.requester?.trim() || null,
      tags: [
        ...new Set(
          t.tagsText
            .split(",")
            .map((s) => s.trim().replace(/^#/, "").toLowerCase())
            .filter(Boolean),
        ),
      ],
      steps: t.steps.map((s) => s.trim()).filter(Boolean),
    })),
  };
}

export function PlanEditor({ noteId }: { noteId: string }) {
  const router = useRouter();
  const { categories } = useCategories();
  const [note, setNote] = useState<NoteInfo | null>(null);
  const [draft, setDraft] = useState<EditDraft | null>(null);
  const [planning, setPlanning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [revision, setRevision] = useState("");
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const autoStarted = useRef<string | null>(null);

  const requestPlan = useCallback(
    async (opts: { revisionNote?: string; previous?: Draft } = {}) => {
      setPlanning(true);
      setError(null);
      try {
        const res = await fetch("/api/plan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            note_id: noteId,
            revision_note: opts.revisionNote || undefined,
            previous_draft: opts.previous,
          }),
        });
        const body = (await res.json().catch(() => ({}))) as { draft?: Draft; error?: string };
        if (!res.ok || !body.draft) throw new Error(body.error ?? `Gagal (${res.status}).`);
        setDraft(toEdit(body.draft));
        setRevision("");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Gagal menghubungi server.");
      } finally {
        setPlanning(false);
      }
    },
    [noteId],
  );

  useEffect(() => {
    if (autoStarted.current === noteId) return;
    autoStarted.current = noteId;
    void (async () => {
      const { data, error: loadError } = await getSupabase()
        .from("notes")
        .select("raw_text, kind, todos(count)")
        .eq("id", noteId)
        .maybeSingle();
      if (loadError || !data) {
        setError(loadError?.message ?? "Catatan tidak ditemukan.");
        return;
      }
      const todoCount = (data.todos as { count: number }[] | null)?.[0]?.count ?? 0;
      setNote({ raw_text: data.raw_text, kind: data.kind, todoCount });
      if (todoCount === 0) await requestPlan();
    })();
  }, [noteId, requestPlan]);

  const current = useMemo(() => (draft ? fromEdit(draft) : null), [draft]);
  const missing = useMemo(
    () => (current && note ? uncoveredLines(current, note.raw_text) : []),
    [current, note],
  );
  const numbered = useMemo(() => (note ? numberLines(note.raw_text) : null), [note]);

  function updateTodo(key: string, patch: Partial<EditTodo>) {
    setDraft((d) => d && { ...d, todos: d.todos.map((t) => (t.key === key ? { ...t, ...patch } : t)) });
  }

  function moveTodo(index: number, delta: number) {
    setDraft((d) => {
      if (!d) return d;
      const target = index + delta;
      if (target < 0 || target >= d.todos.length) return d;
      const todos = [...d.todos];
      [todos[index], todos[target]] = [todos[target], todos[index]];
      return { ...d, todos };
    });
  }

  function removeTodo(key: string) {
    setDraft((d) => d && { ...d, todos: d.todos.filter((t) => t.key !== key) });
  }

  function addTodo() {
    setDraft(
      (d) =>
        d && {
          ...d,
          todos: [
            ...d.todos,
            {
              key: nextKey(),
              title: "",
              requester: null,
              priority: "Medium",
              tags: [],
              tagsText: "",
              reason: "",
              approach: "",
              steps: [""],
              source_lines: [],
              category_id: null,
            },
          ],
        },
    );
  }

  async function save() {
    if (!current || !note) return;
    const parsed = draftSchema.safeParse(current);
    if (!parsed.success) {
      setError("Periksa lagi: setiap to-do wajib punya judul, dan isian tidak boleh terlalu panjang.");
      return;
    }
    if (
      note.todoCount > 0 &&
      !window.confirm("Catatan ini sudah punya to-do. Simpan akan mengganti semuanya, termasuk centang. Lanjut?")
    ) {
      return;
    }
    setSaving(true);
    setError(null);
    const { error: saveError } = await getSupabase().rpc("save_plan", {
      p_note_id: noteId,
      p_summary: parsed.data.summary,
      p_questions: parsed.data.questions,
      p_todos: parsed.data.todos.map((t) => ({
        title: t.title,
        requester: t.requester,
        priority: t.priority,
        tags: t.tags,
        reason: t.reason,
        approach: t.approach,
        steps: t.steps,
        category_id: t.category_id,
      })),
    });
    setSaving(false);
    if (saveError) {
      setError(`Gagal menyimpan: ${saveError.message}`);
      return;
    }
    emit(NOTES_CHANGED);
    // The route stays mounted (hidden) after navigating away; clear it so a
    // later visit reloads the note instead of showing this saved draft.
    setDraft(null);
    setNote(null);
    autoStarted.current = null;
    router.push("/");
  }

  const busy = planning || saving;
  const activeLines = new Set(draft?.todos.find((t) => t.key === activeKey)?.source_lines ?? []);
  const lineOwners = new Map<number, number[]>();
  draft?.todos.forEach((t, i) => {
    for (const n of t.source_lines) lineOwners.set(n, [...(lineOwners.get(n) ?? []), i + 1]);
  });

  function focusTodo(lineNo: number) {
    const owner = draft?.todos.find((t) => t.source_lines.includes(lineNo));
    if (!owner) return;
    setActiveKey(owner.key);
    document.getElementById(`todo-${owner.key}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  return (
    <main className="w-full pt-2">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-paper">Tinjau hasil AI</h1>
          <p className="mt-1 text-sm text-paper-dim">
            Belum ada yang tersimpan sebagai to-do. Ubah seperlunya, lalu simpan.
          </p>
        </div>
        <Link href="/" className="btn-outline">
          Kembali ke to-do
        </Link>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        {/* Source text: every line, with which to-do it went into. */}
        <section aria-label="Teks asli" className="panel p-4 lg:sticky lg:top-24">
          <div className="mb-2 flex items-baseline justify-between">
            <h2 className="text-sm font-medium text-paper-dim">Teks asli</h2>
            <span className="text-xs text-paper-faint">tersimpan sejak dicatat</span>
          </div>
          <div className="max-h-[calc(100vh-15rem)] overflow-auto rounded-lg border border-rule bg-ink-sunk py-2">
            {!numbered && <p className="px-4 py-2 text-sm text-paper-faint">Memuat...</p>}
            {numbered && (
              <ol className="font-mono text-[13px] leading-6">
                {numbered.lines.map((line, i) => {
                  const n = i + 1;
                  const owners = lineOwners.get(n);
                  const isMissing = missing.includes(n);
                  const isActive = activeLines.has(n);
                  return (
                    <li
                      key={n}
                      onClick={() => focusTodo(n)}
                      className={`grid cursor-default grid-cols-[2.5rem_1fr_auto] border-l-2 pr-3 transition-colors duration-150 ${
                        isActive
                          ? "border-accent bg-accent/12 text-paper"
                          : isMissing
                            ? "border-warn bg-warn/10 text-paper"
                            : "border-transparent text-paper-dim"
                      } ${owners ? "cursor-pointer" : ""}`}
                    >
                      <span className={`select-none pr-3 text-right ${isActive ? "text-accent" : "text-paper-faint"}`}>
                        {n}
                      </span>
                      <span className="whitespace-pre-wrap break-words">{line || " "}</span>
                      <span className="select-none pl-3 text-[11px] text-paper-faint">
                        {owners ? owners.map((o) => `#${o}`).join(" ") : isMissing ? "terlewat" : ""}
                      </span>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
          {draft && (
            <p className="mt-2 text-xs text-paper-faint">
              Arahkan kursor ke to-do untuk melihat baris asalnya. Klik baris untuk melompat ke to-do-nya.
            </p>
          )}
        </section>

        {/* Draft */}
        <section aria-label="Draft to-do" className="panel min-w-0 p-5">
          {error && (
            <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-danger/40 bg-danger/10 px-3 py-2.5 text-sm text-danger">
              <span>{error}</span>
              {note && !draft && !planning && (
                <button className="btn-ghost" onClick={() => void requestPlan()}>
                  Coba lagi
                </button>
              )}
            </div>
          )}

          {note && !draft && !planning && !error && note.todoCount > 0 && (
            <div className="rounded-lg border border-rule bg-ink-card px-4 py-4">
              <p className="text-paper">Catatan ini sudah punya to-do.</p>
              <p className="mt-1 text-sm text-paper-dim">
                Merapikan ulang membuat draft baru. To-do lama baru diganti kalau Anda menyimpan draft itu.
              </p>
              <button className="btn-primary mt-4" onClick={() => void requestPlan()}>
                Rapikan ulang
              </button>
            </div>
          )}

          {planning && (
            <div aria-live="polite" className="space-y-3">
              <p className="text-sm text-accent">AI sedang menyusun to-do dari teks di samping...</p>
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-28 animate-pulse rounded-lg bg-ink-card" />
              ))}
            </div>
          )}

          {draft && !planning && (
            <>
              {missing.length > 0 && (
                <p className="mb-4 rounded-md border border-warn/40 bg-warn/10 px-3 py-2.5 text-sm text-warn">
                  Baris {missing.join(", ")} belum masuk ke to-do mana pun. Kalau memang tidak perlu, biarkan saja.
                </p>
              )}

              {note?.kind === "meeting" && (
                <label className="mb-6 block">
                  <span className="mb-1 block text-sm font-medium text-paper-dim">Notulen</span>
                  <textarea
                    className="field"
                    rows={4}
                    value={draft.summary ?? ""}
                    onChange={(e) => setDraft({ ...draft, summary: e.target.value })}
                  />
                </label>
              )}

              <ol className="space-y-3">
                {draft.todos.map((todo, i) => (
                  <TodoEditor
                    key={todo.key}
                    todo={todo}
                    index={i}
                    count={draft.todos.length}
                    categories={categories ?? []}
                    active={todo.key === activeKey}
                    onActivate={(on) => setActiveKey(on ? todo.key : null)}
                    onChange={(patch) => updateTodo(todo.key, patch)}
                    onMove={(delta) => moveTodo(i, delta)}
                    onRemove={() => removeTodo(todo.key)}
                  />
                ))}
              </ol>
              <button className="btn-ghost mt-2" onClick={addTodo} disabled={busy}>
                Tambah to-do
              </button>

              <section className="mt-8">
                <h2 className="text-sm font-medium text-paper-dim">Perlu ditanyakan</h2>
                <p className="mb-2 text-xs text-paper-faint">Info yang tidak ada di catatan. AI tidak mengarangnya.</p>
                <div className="space-y-1.5">
                  {draft.questions.map((q, i) => (
                    <div key={i} className="flex gap-2">
                      <input
                        className="field py-1.5"
                        value={q}
                        aria-label={`Pertanyaan ${i + 1}`}
                        onChange={(e) =>
                          setDraft({ ...draft, questions: draft.questions.map((x, j) => (j === i ? e.target.value : x)) })
                        }
                      />
                      <button
                        className="btn-danger"
                        aria-label="Hapus pertanyaan"
                        onClick={() => setDraft({ ...draft, questions: draft.questions.filter((_, j) => j !== i) })}
                      >
                        Hapus
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  className="btn-ghost btn-sm mt-1.5"
                  onClick={() => setDraft({ ...draft, questions: [...draft.questions, ""] })}
                >
                  Tambah pertanyaan
                </button>
              </section>

              <section className="mt-8">
                <h2 className="mb-2 text-sm font-medium text-paper-dim">Minta AI menyusun ulang</h2>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
                  <textarea
                    className="field"
                    rows={2}
                    value={revision}
                    onChange={(e) => setRevision(e.target.value)}
                    placeholder="mis. gabungkan nomor 2 dan 3, turunkan prioritas report jasper"
                    aria-label="Permintaan revisi"
                  />
                  <button
                    className="btn-ghost shrink-0 border border-rule"
                    disabled={busy || !revision.trim() || !current}
                    onClick={() => current && void requestPlan({ revisionNote: revision.trim(), previous: current })}
                  >
                    Susun ulang
                  </button>
                </div>
              </section>
            </>
          )}
        </section>
      </div>

      {draft && !planning && (
        <div className="sticky bottom-0 z-30 mt-6 rounded-t-xl border border-b-0 border-rule bg-ink-raised/95 px-5 backdrop-blur">
          <div className="flex flex-wrap items-center justify-end gap-3 py-3">
            <span className="mr-auto text-sm text-paper-faint">
              {draft.todos.length} to-do siap disimpan
            </span>
            <Link href="/" className="btn-ghost">
              Batal, simpan teksnya saja
            </Link>
            <button className="btn-primary" onClick={() => void save()} disabled={busy || draft.todos.length === 0}>
              {saving ? "Menyimpan..." : `Simpan ${draft.todos.length} to-do`}
            </button>
          </div>
        </div>
      )}
    </main>
  );
}

function TodoEditor({
  todo,
  index,
  count,
  categories,
  active,
  onActivate,
  onChange,
  onMove,
  onRemove,
}: {
  todo: EditTodo;
  index: number;
  count: number;
  categories: Category[];
  active: boolean;
  onActivate: (on: boolean) => void;
  onChange: (patch: Partial<EditTodo>) => void;
  onMove: (delta: number) => void;
  onRemove: () => void;
}) {
  const setStep = (i: number, value: string) => onChange({ steps: todo.steps.map((s, j) => (j === i ? value : s)) });

  return (
    <li
      id={`todo-${todo.key}`}
      onMouseEnter={() => onActivate(true)}
      onMouseLeave={() => onActivate(false)}
      onFocusCapture={() => onActivate(true)}
      className={`relative grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-3 rounded-lg border bg-ink-card py-4 pr-4 transition-colors duration-150 ${
        active ? "border-accent/70" : todo.uncovered ? "border-warn/60" : "border-rule"
      }`}
    >
      <span className={`pt-2 text-right text-lg font-semibold tabular-nums ${active ? "text-accent" : "text-paper-faint"}`}>
        {index + 1}
      </span>

      <div className="min-w-0 space-y-3">
        <div className="flex items-start gap-2">
          <input
            className="field border-transparent bg-transparent px-2 text-base font-medium hover:border-rule focus:bg-ink-sunk"
            value={todo.title}
            onChange={(e) => onChange({ title: e.target.value })}
            placeholder="Apa yang perlu dikerjakan?"
            aria-label={`Judul to-do ${index + 1}`}
          />
          <div className="flex shrink-0 pt-1">
            <button className="btn-ghost btn-sm" onClick={() => onMove(-1)} disabled={index === 0} aria-label="Naikkan">
              ↑
            </button>
            <button className="btn-ghost btn-sm" onClick={() => onMove(1)} disabled={index === count - 1} aria-label="Turunkan">
              ↓
            </button>
            <button className="btn-danger btn-sm" onClick={onRemove} aria-label={`Hapus to-do ${index + 1}`}>
              Hapus
            </button>
          </div>
        </div>

        {todo.uncovered && (
          <p className="px-2 text-xs text-warn">
            AI melewatkan baris ini, jadi Krono menambahkannya apa adanya. Ubah atau hapus.
          </p>
        )}

        <div className="grid gap-2 px-2 sm:grid-cols-[8.5rem_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <label className="block">
            <span className="mb-1 block text-xs text-paper-faint">Prioritas</span>
            <div className="relative">
              <select
                className="field appearance-none py-1.5 pl-7"
                value={todo.priority}
                onChange={(e) => onChange({ priority: e.target.value as Priority })}
              >
                {PRIORITIES.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
              <span aria-hidden className="pointer-events-none absolute left-2.5 top-1/2 flex -translate-y-1/2">
                <PriorityMark priority={todo.priority} className="text-[0px]" />
              </span>
            </div>
          </label>
          <label className="block">
            <span className="mb-1 block text-xs text-paper-faint">Kategori</span>
            <CategorySelect
              categories={categories}
              value={todo.category_id}
              onChange={(category_id) => onChange({ category_id })}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs text-paper-faint">Diminta oleh</span>
            <input
              className="field py-1.5"
              value={todo.requester ?? ""}
              onChange={(e) => onChange({ requester: e.target.value || null })}
              placeholder="tidak disebut"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs text-paper-faint">Tag, pisahkan dengan koma</span>
            <input className="field py-1.5" value={todo.tagsText} onChange={(e) => onChange({ tagsText: e.target.value })} />
          </label>
        </div>

        <div className="grid gap-2 px-2 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-xs text-paper-faint">Kenapa duluan</span>
            <textarea className="field py-1.5" rows={2} value={todo.reason} onChange={(e) => onChange({ reason: e.target.value })} />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs text-paper-faint">Pendekatan</span>
            <textarea
              className="field py-1.5"
              rows={2}
              value={todo.approach}
              onChange={(e) => onChange({ approach: e.target.value })}
            />
          </label>
        </div>

        <div className="px-2">
          <span className="mb-1 block text-xs text-paper-faint">Langkah</span>
          <ul className="space-y-1">
            {todo.steps.map((step, i) => (
              <li key={i} className="flex items-center gap-2">
                <span aria-hidden className="size-3.5 shrink-0 rounded-[3px] border border-rule-strong" />
                <input
                  className="field border-transparent bg-transparent px-1.5 py-1 hover:border-rule focus:bg-ink-sunk"
                  value={step}
                  onChange={(e) => setStep(i, e.target.value)}
                  aria-label={`Langkah ${i + 1}`}
                  placeholder="Langkah berikutnya"
                />
                <button
                  className="btn-danger btn-sm"
                  aria-label={`Hapus langkah ${i + 1}`}
                  onClick={() => onChange({ steps: todo.steps.filter((_, j) => j !== i) })}
                >
                  Hapus
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-1 flex items-center justify-between">
            <button className="btn-ghost btn-sm" onClick={() => onChange({ steps: [...todo.steps, ""] })}>
              Tambah langkah
            </button>
            <LineRefs lines={todo.source_lines} />
          </div>
        </div>
      </div>
    </li>
  );
}
