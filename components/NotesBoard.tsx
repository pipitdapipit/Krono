"use client";

import { useMemo, useState } from "react";
import { collectTags, isArchived, matchesSearch, matchesTag, type Note } from "@/lib/notes/logic";
import { useNotes } from "@/lib/notes/useNotes";
import { IconSearch } from "./icons";
import { NoteCard } from "./NoteCard";
import { dayLabel, TagChip } from "./ui";

/** Archive: notes whose to-dos are all done, as a log grouped by day. */
export function NotesBoard() {
  const { notes, error, patchTodo, deleteNote } = useNotes();
  const [query, setQuery] = useState("");
  const [tag, setTag] = useState<string | null>(null);

  const archived = useMemo(() => (notes ?? []).filter(isArchived), [notes]);
  const tags = useMemo(() => collectTags(archived), [archived]);
  const visible = archived.filter((n) => matchesSearch(n, query) && matchesTag(n, tag));

  const days: { label: string; notes: Note[] }[] = [];
  for (const note of visible) {
    const label = dayLabel(note.created_at);
    const last = days.at(-1);
    if (last?.label === label) last.notes.push(note);
    else days.push({ label, notes: [note] });
  }

  return (
    <section className="panel mx-auto max-w-4xl p-5" aria-labelledby="archive-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 id="archive-title" className="text-lg font-semibold text-paper">
            Arsip
          </h1>
          <p className="text-sm text-paper-faint">Catatan yang semua to-do-nya sudah selesai.</p>
        </div>
        <span className="text-sm text-paper-faint">{archived.length} catatan</span>
      </div>

      <div className="mt-4 space-y-3">
        <label className="relative block">
          <IconSearch className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-paper-faint" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari di arsip"
            aria-label="Cari di arsip"
            className="field pl-9"
          />
        </label>
        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {tags.map((t) => (
              <TagChip key={t} tag={t} active={tag === t} onClick={() => setTag(tag === t ? null : t)} />
            ))}
          </div>
        )}
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">
          {error}
        </p>
      )}
      {notes === null && !error && <p className="mt-6 text-sm text-paper-faint">Memuat arsip...</p>}
      {notes !== null && visible.length === 0 && (
        <p className="mt-6 text-sm text-paper-dim">
          {query || tag
            ? "Tidak ada catatan yang cocok."
            : "Arsip masih kosong. Catatan pindah ke sini setelah semua to-do-nya selesai."}
        </p>
      )}

      <div className="mt-6 space-y-6">
        {days.map((day) => (
          <section key={day.label} aria-label={day.label}>
            <h2 className="mb-4 grid grid-cols-[3.25rem_minmax(0,1fr)] gap-x-4 text-sm font-medium text-paper-dim sm:grid-cols-[4rem_minmax(0,1fr)]">
              <span aria-hidden />
              <span className="-ml-[5px] flex items-center gap-3">
                <span aria-hidden className="size-2.5 rounded-full border-2 border-accent bg-ink-raised" />
                {day.label}
              </span>
            </h2>
            {day.notes.map((note) => (
              <NoteCard key={note.id} note={note} onPatchTodo={patchTodo} onDelete={deleteNote} onTagClick={setTag} />
            ))}
          </section>
        ))}
      </div>
    </section>
  );
}
