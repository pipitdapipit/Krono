"use client";

import Link from "next/link";
import { useState } from "react";
import { toggleStep, toggleTodo, type Step, type TodoPatch, type TodoWithNote } from "@/lib/notes/logic";
import type { TodoEdit } from "@/lib/notes/useNotes";
import type { Category } from "@/lib/categories";
import { PRIORITIES, type Priority } from "@/lib/plan/schema";
import { IconCheck, IconChevron } from "./icons";
import { CategoryChip, CategorySelect, formatWhen, PriorityChip, TagChip } from "./ui";

interface Props {
  todo: TodoWithNote;
  /** The first open to-do: what to work on now. */
  next?: boolean;
  categories: Category[];
  onPatch: (patch: TodoPatch) => void;
  onSave: (fields: TodoEdit) => Promise<boolean>;
  onDelete: () => void;
  onTagClick: (tag: string) => void;
}

export function TaskCard({ todo, next = false, categories, onPatch, onSave, onDelete, onTagClick }: Props) {
  const [open, setOpen] = useState(next || todo.steps.length <= 4);
  const [editing, setEditing] = useState(false);

  if (editing) {
    return (
      <TaskEditForm
        todo={todo}
        categories={categories}
        onCancel={() => setEditing(false)}
        onDelete={onDelete}
        onSave={async (fields) => {
          if (await onSave(fields)) setEditing(false);
        }}
      />
    );
  }

  const category = categories.find((c) => c.id === todo.category_id);
  const stepsDone = todo.steps.filter((s) => s.done).length;
  const progress = todo.steps.length ? stepsDone / todo.steps.length : 0;

  return (
    <article
      className={`rounded-lg border p-4 transition-colors ${
        next
          ? "border-accent/70 bg-accent/[0.07] shadow-[0_0_0_1px_rgb(99_102_241/0.25),0_8px_30px_-12px_rgb(99_102_241/0.45)]"
          : "border-rule bg-ink-card hover:border-rule-strong"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-[15px] font-medium leading-snug text-paper">{todo.title}</h3>
          <p className="mt-0.5 text-xs text-paper-faint">
            Requester: {todo.requester ?? <span className="italic">belum diketahui</span>}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2">
          {next ? (
            <span className="rounded-full border border-accent/60 bg-accent/15 px-2.5 py-0.5 text-xs font-medium text-accent-soft">
              Kerjakan berikutnya
            </span>
          ) : (
            <PriorityChip priority={todo.priority} />
          )}
          {todo.steps.length > 0 && (
            <div className="flex items-center gap-2" title={`${stepsDone} dari ${todo.steps.length} langkah`}>
              <div className="h-1 w-16 overflow-hidden rounded-full bg-rule">
                <div className="h-full rounded-full bg-accent" style={{ width: `${progress * 100}%` }} />
              </div>
              <span className="text-xs tabular-nums text-paper-faint">
                {stepsDone}/{todo.steps.length}
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {next && <PriorityChip priority={todo.priority} />}
        {category && <CategoryChip category={category} />}
        {todo.tags.map((tag) => (
          <TagChip key={tag} tag={tag} onClick={() => onTagClick(tag)} />
        ))}
      </div>

      {todo.reason && <p className="mt-3 text-sm text-paper-dim">{todo.reason}</p>}

      {todo.steps.length > 0 && (
        <div className="mt-3">
          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            className="flex items-center gap-1 text-xs text-paper-faint hover:text-paper-dim"
          >
            <IconChevron className={`size-3.5 transition-transform ${open ? "rotate-90" : ""}`} />
            Langkah dari AI
          </button>
          {open && (
            <ul className="mt-2 space-y-1.5">
              {todo.steps.map((step, i) => (
                <li key={i}>
                  <label className="flex cursor-pointer items-start gap-2.5 text-sm">
                    <input
                      type="checkbox"
                      checked={step.done}
                      onChange={() => onPatch(toggleStep(todo, i))}
                      className="mt-0.5 size-4 shrink-0 cursor-pointer rounded accent-accent"
                    />
                    <span className={step.done ? "text-paper-faint line-through" : "text-paper-dim"}>{step.title}</span>
                  </label>
                </li>
              ))}
            </ul>
          )}
          {open && todo.approach && (
            <p className="mt-2 text-xs text-paper-faint">Pendekatan: {todo.approach}</p>
          )}
        </div>
      )}

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-rule pt-3">
        <Link
          href={`/notes/${todo.note.id}`}
          className="truncate text-xs text-paper-faint hover:text-paper-dim"
          title="Buka catatan asal"
        >
          Dicatat {formatWhen(todo.note.created_at)}
        </Link>
        <div className="flex shrink-0 items-center gap-1">
          <button className="btn-ghost btn-sm py-1" onClick={() => setEditing(true)}>
            Edit
          </button>
          <button
            className={next ? "btn-primary btn-sm py-1" : "btn-outline btn-sm py-1"}
            onClick={() => onPatch(toggleTodo(todo))}
          >
            <IconCheck className="size-3.5" />
            Tandai selesai
          </button>
        </div>
      </div>
    </article>
  );
}

interface EditStep extends Step {
  key: number;
}

/** Inline editor for a saved to-do. Nothing is written until "Simpan". */
function TaskEditForm({
  todo,
  categories,
  onSave,
  onCancel,
  onDelete,
}: {
  todo: TodoWithNote;
  categories: Category[];
  onSave: (fields: TodoEdit) => Promise<void>;
  onCancel: () => void;
  onDelete: () => void;
}) {
  const [title, setTitle] = useState(todo.title);
  const [priority, setPriority] = useState<Priority>(todo.priority);
  const [requester, setRequester] = useState(todo.requester ?? "");
  const [categoryId, setCategoryId] = useState<string | null>(todo.category_id);
  const [tagsText, setTagsText] = useState(todo.tags.join(", "));
  const [steps, setSteps] = useState<EditStep[]>(todo.steps.map((s, i) => ({ ...s, key: i })));
  const [nextKey, setNextKey] = useState(todo.steps.length);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setError("Judul tidak boleh kosong.");
      return;
    }
    setBusy(true);
    await onSave({
      title: title.trim(),
      priority,
      requester: requester.trim() || null,
      tags: [
        ...new Set(
          tagsText
            .split(",")
            .map((t) => t.trim().replace(/^#/, "").toLowerCase())
            .filter(Boolean),
        ),
      ],
      steps: steps.filter((s) => s.title.trim()).map(({ title: t, done }) => ({ title: t.trim(), done })),
      done_at: todo.done_at,
      category_id: categoryId,
    });
    setBusy(false);
  }

  return (
    <form
      onSubmit={submit}
      onKeyDown={(e) => {
        if (e.key === "Escape") onCancel();
      }}
      className="space-y-3 rounded-lg border border-accent/60 bg-ink-card p-4"
      aria-label={`Edit to-do: ${todo.title}`}
    >
      <input
        className="field text-[15px] font-medium"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        aria-label="Judul"
        autoFocus
      />
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-xs text-paper-faint">Prioritas</span>
          <select className="field py-1.5" value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
            {PRIORITIES.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-xs text-paper-faint">Kategori</span>
          <CategorySelect categories={categories} value={categoryId} onChange={setCategoryId} />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs text-paper-faint">Requester</span>
          <input
            className="field py-1.5"
            value={requester}
            onChange={(e) => setRequester(e.target.value)}
            placeholder="belum diketahui"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs text-paper-faint">Tag, pisahkan dengan koma</span>
          <input className="field py-1.5" value={tagsText} onChange={(e) => setTagsText(e.target.value)} />
        </label>
      </div>

      <div>
        <span className="mb-1 block text-xs text-paper-faint">Langkah</span>
        <ul className="space-y-1">
          {steps.map((step, i) => (
            <li key={step.key} className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={step.done}
                onChange={() => setSteps(steps.map((s, j) => (j === i ? { ...s, done: !s.done } : s)))}
                className="size-4 shrink-0 accent-accent"
                aria-label={`Langkah ${i + 1} selesai`}
              />
              <input
                className="field py-1"
                value={step.title}
                onChange={(e) => setSteps(steps.map((s, j) => (j === i ? { ...s, title: e.target.value } : s)))}
                aria-label={`Langkah ${i + 1}`}
                placeholder="Langkah berikutnya"
              />
              <button
                type="button"
                className="btn-danger btn-sm"
                onClick={() => setSteps(steps.filter((_, j) => j !== i))}
                aria-label={`Hapus langkah ${i + 1}`}
              >
                Hapus
              </button>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className="btn-ghost btn-sm mt-1"
          onClick={() => {
            setSteps([...steps, { title: "", done: false, key: nextKey }]);
            setNextKey(nextKey + 1);
          }}
        >
          Tambah langkah
        </button>
      </div>

      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}

      <div className="flex items-center justify-between gap-2 border-t border-rule pt-3">
        <button type="button" className="btn-danger btn-sm" onClick={onDelete} disabled={busy}>
          Hapus to-do
        </button>
        <div className="flex gap-2">
          <button type="button" className="btn-ghost btn-sm py-1" onClick={onCancel} disabled={busy}>
            Batal
          </button>
          <button className="btn-primary btn-sm py-1" disabled={busy}>
            {busy ? "Menyimpan..." : "Simpan"}
          </button>
        </div>
      </div>
    </form>
  );
}
