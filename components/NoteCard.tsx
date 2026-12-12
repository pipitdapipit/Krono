"use client";

import Link from "next/link";
import { useState } from "react";
import { sortTodos, toggleStep, toggleTodo, type Note, type Todo, type TodoPatch } from "@/lib/notes/logic";
import { formatTime, PriorityMark, TagChip } from "./ui";

interface Props {
  note: Note;
  onPatchTodo: (todo: Todo, patch: TodoPatch) => void;
  onDelete: (note: Note) => void;
  onTagClick: (tag: string) => void;
}

/** One captured note, shown as an entry in the day's log. */
export function NoteCard({ note, onPatchTodo, onDelete, onTagClick }: Props) {
  const [showRaw, setShowRaw] = useState(false);
  const todos = sortTodos(note.todos);
  const planned = todos.length > 0;
  const doneCount = todos.filter((t) => t.done_at).length;
  const allDone = planned && doneCount === todos.length;

  return (
    <article className="group grid grid-cols-[3.25rem_minmax(0,1fr)] gap-x-4 sm:grid-cols-[4rem_minmax(0,1fr)]">
      <div className="pt-0.5 text-right">
        <time dateTime={note.created_at} className="text-sm tabular-nums text-paper-dim">
          {formatTime(note.created_at)}
        </time>
        {planned && (
          <div className="mt-0.5 text-xs tabular-nums text-paper-faint">
            {doneCount}/{todos.length}
          </div>
        )}
      </div>

      <div className={`min-w-0 border-l pb-8 pl-4 sm:pl-5 ${planned ? "border-rule" : "border-warn/60"}`}>
        {!planned && (
          <div className="space-y-3">
            <pre className="max-h-60 overflow-auto whitespace-pre-wrap font-mono text-[13px] leading-6 text-paper-dim">
              {note.raw_text}
            </pre>
            <div className="flex flex-wrap items-center gap-3">
              <Link href={`/notes/${note.id}`} className="btn-primary">
                Rapikan dengan AI
              </Link>
              <span className="text-sm text-warn">Belum dirapikan. Teksnya sudah tersimpan.</span>
            </div>
          </div>
        )}

        {planned && (
          <ol className={`space-y-4 ${allDone ? "opacity-60" : ""}`}>
            {todos.map((todo) => (
              <TodoItem
                key={todo.id}
                todo={todo}
                onPatch={(patch) => onPatchTodo(todo, patch)}
                onTagClick={onTagClick}
              />
            ))}
          </ol>
        )}

        {note.questions.length > 0 && (
          <div className="mt-4 rounded-[5px] bg-ink-raised px-3 py-2.5">
            <p className="mb-1 text-xs font-medium text-paper-dim">Perlu ditanyakan</p>
            <ul className="space-y-0.5 text-sm text-paper-dim">
              {note.questions.map((q, i) => (
                <li key={i} className="flex gap-2">
                  <span aria-hidden className="text-paper-faint">?</span>
                  {q}
                </li>
              ))}
            </ul>
          </div>
        )}

        {planned && showRaw && (
          <pre className="mt-4 max-h-60 overflow-auto whitespace-pre-wrap rounded-[5px] bg-ink-sunk px-3 py-2.5 font-mono text-[13px] leading-6 text-paper-dim">
            {note.raw_text}
          </pre>
        )}

        <div className="mt-3 flex flex-wrap gap-1 opacity-70 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
          {planned && (
            <button className="btn-ghost btn-sm" onClick={() => setShowRaw(!showRaw)} aria-expanded={showRaw}>
              {showRaw ? "Tutup teks asli" : "Lihat teks asli"}
            </button>
          )}
          {planned && (
            <Link href={`/notes/${note.id}`} className="btn-ghost btn-sm">
              Rapikan ulang
            </Link>
          )}
          <button className="btn-danger btn-sm" onClick={() => onDelete(note)}>
            Hapus catatan
          </button>
        </div>
      </div>
    </article>
  );
}

function TodoItem({
  todo,
  onPatch,
  onTagClick,
}: {
  todo: Todo;
  onPatch: (patch: TodoPatch) => void;
  onTagClick: (tag: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const done = todo.done_at !== null;
  const stepsDone = todo.steps.filter((s) => s.done).length;
  const hasDetail = Boolean(todo.reason || todo.approach);

  return (
    <li className="flex items-start gap-3">
      <input
        type="checkbox"
        checked={done}
        onChange={() => onPatch(toggleTodo(todo))}
        className="mt-[3px] size-4 shrink-0 cursor-pointer accent-accent"
        aria-label={`Tandai selesai: ${todo.title}`}
      />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h3 className={`text-[15px] font-medium leading-snug ${done ? "text-paper-faint line-through" : "text-paper"}`}>
            {todo.title}
          </h3>
          {todo.requester && <span className="text-sm text-paper-dim">{todo.requester}</span>}
        </div>

        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
          <PriorityMark priority={todo.priority} />
          {todo.steps.length > 0 && (
            <span className="text-xs tabular-nums text-paper-faint">
              {stepsDone} dari {todo.steps.length} langkah
            </span>
          )}
          {todo.tags.map((tag) => (
            <TagChip key={tag} tag={tag} onClick={() => onTagClick(tag)} />
          ))}
          {hasDetail && (
            <button
              type="button"
              onClick={() => setOpen(!open)}
              aria-expanded={open}
              className="text-xs text-paper-faint underline-offset-2 hover:text-paper hover:underline"
            >
              {open ? "Sembunyikan alasan" : "Alasan dan pendekatan"}
            </button>
          )}
        </div>

        {open && hasDetail && (
          <dl className="mt-2 grid gap-1 text-sm sm:grid-cols-[auto_1fr] sm:gap-x-3">
            {todo.reason && (
              <>
                <dt className="text-paper-faint">Kenapa duluan</dt>
                <dd className="text-paper-dim">{todo.reason}</dd>
              </>
            )}
            {todo.approach && (
              <>
                <dt className="text-paper-faint">Pendekatan</dt>
                <dd className="text-paper-dim">{todo.approach}</dd>
              </>
            )}
          </dl>
        )}

        {todo.steps.length > 0 && (
          <ul className="mt-2 space-y-1">
            {todo.steps.map((step, i) => (
              <li key={i}>
                <label className="flex cursor-pointer items-start gap-2.5 text-sm">
                  <input
                    type="checkbox"
                    checked={step.done}
                    onChange={() => onPatch(toggleStep(todo, i))}
                    className="mt-[3px] size-3.5 shrink-0 cursor-pointer accent-accent"
                  />
                  <span className={step.done ? "text-paper-faint line-through" : "text-paper-dim"}>{step.title}</span>
                </label>
              </li>
            ))}
          </ul>
        )}
      </div>
    </li>
  );
}
