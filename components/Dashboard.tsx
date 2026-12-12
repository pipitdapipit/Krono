"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { Category } from "@/lib/categories";
import { emit, OPEN_CAPTURE } from "@/lib/events";
import { isToday, matchesTodo, openTodos, recentlyDone, toggleTodo, type Note } from "@/lib/notes/logic";
import {
  categoryKey,
  GROUP_MODES,
  groupTodos,
  type GroupMode,
  matchesFilters,
  NO_CATEGORY,
  PRIORITY_ORDER,
} from "@/lib/notes/grouping";
import { buildSummary } from "@/lib/notes/summary";
import { useCategories } from "@/lib/notes/useCategories";
import type { Priority } from "@/lib/plan/schema";
import { useNotes } from "@/lib/notes/useNotes";
import { IconChevron, IconSearch } from "./icons";
import { TaskCard } from "./TaskCard";
import { CategoryDot, formatTime, formatWhen, PriorityMark, TagChip } from "./ui";

export function Dashboard() {
  const { categories } = useCategories();
  return <DashboardView {...useNotes()} categories={categories ?? []} />;
}

type DashboardProps = ReturnType<typeof useNotes> & { categories: Category[] };

const GROUP_KEY = "krono:group-by";
const GROUP_LABEL: Record<GroupMode, string> = { none: "Tidak", priority: "Prioritas", category: "Kategori" };

const toggle = <T,>(list: T[], value: T) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);

/** The dashboard itself, driven only by props. */
export function DashboardView({
  notes,
  error,
  patchTodo,
  deleteNote,
  updateTodo,
  deleteTodo,
  categories,
}: DashboardProps) {
  const [query, setQuery] = useState("");
  const [tag, setTag] = useState<string | null>(null);
  const [groupBy, setGroupBy] = useState<GroupMode>("none");
  const [priorityFilter, setPriorityFilter] = useState<Priority[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<string[]>([]);
  const [collapsed, setCollapsed] = useState<string[]>([]);

  // localStorage exists only in the browser, so read it after mounting.
  useEffect(() => {
    const saved = window.localStorage.getItem(GROUP_KEY) as GroupMode | null;
    if (saved && GROUP_MODES.includes(saved)) setGroupBy(saved); // eslint-disable-line react-hooks/set-state-in-effect -- restore preference
  }, []);

  function chooseGroup(mode: GroupMode) {
    setGroupBy(mode);
    setCollapsed([]);
    window.localStorage.setItem(GROUP_KEY, mode);
  }

  const all = useMemo(() => notes ?? [], [notes]);
  const open = useMemo(() => openTodos(all), [all]);
  // Reads the clock, so only once data has loaded in the browser; during the
  // server prerender notes is null and no date may be evaluated.
  const done = useMemo(() => (notes ? recentlyDone(notes) : []), [notes]);
  const unplanned = all.filter((n) => n.todos.length === 0);
  const questions = all
    .filter((n) => n.todos.some((t) => t.done_at === null))
    .flatMap((n) => n.questions.map((q) => ({ q, noteId: n.id })));
  const tags = [...new Set(open.flatMap((t) => t.tags))].sort();
  const visible = open.filter(
    (t) => matchesTodo(t, query, tag) && matchesFilters(t, priorityFilter, categoryFilter, categories),
  );
  const groups = groupTodos(visible, groupBy, categories);
  // Filter chips only for values that occur among open to-dos.
  const priorityChips = PRIORITY_ORDER.filter((p) => open.some((t) => t.priority === p));
  const usedCategoryKeys = new Set(open.map((t) => categoryKey(t, categories)));
  const categoryChips = [
    ...categories.filter((c) => usedCategoryKeys.has(c.id)).map((c) => ({ key: c.id, label: c.name, color: c.color })),
    ...(usedCategoryKeys.has(NO_CATEGORY) && categories.length > 0
      ? [{ key: NO_CATEGORY, label: "Tanpa kategori", color: null }]
      : []),
  ];
  const doneToday = done.filter((t) => isToday(t.done_at!)).length;
  const urgent = open.filter((t) => t.priority === "Urgent").length;
  const filtering = Boolean(query.trim() || tag || priorityFilter.length || categoryFilter.length);
  const nextId = filtering ? null : (visible[0]?.id ?? null);

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      {/* Open to-dos */}
      <section className="panel p-5" aria-labelledby="open-title">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 id="open-title" className="text-lg font-semibold text-paper">
            To-do aktif
          </h1>
          <span className="text-sm text-paper-faint">{open.length} aktif</span>
        </div>

        {(open.length > 0 || filtering) && (
          <div className="mt-4 space-y-3">
            <label className="relative block">
              <IconSearch className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-paper-faint" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari to-do, requester, atau langkah"
                aria-label="Cari to-do"
                className="field pl-9"
              />
            </label>
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <div role="group" aria-label="Kelompokkan" className="flex items-center gap-2 text-xs text-paper-faint">
                <span>Kelompokkan</span>
                <div className="flex rounded-md border border-rule bg-ink-sunk p-0.5">
                  {GROUP_MODES.map((m) => (
                    <button
                      key={m}
                      type="button"
                      aria-pressed={groupBy === m}
                      onClick={() => chooseGroup(m)}
                      className={`rounded px-2.5 py-1 transition-colors ${
                        groupBy === m ? "bg-ink-card text-paper shadow-sm" : "text-paper-dim hover:text-paper"
                      }`}
                    >
                      {GROUP_LABEL[m]}
                    </button>
                  ))}
                </div>
              </div>
              {(priorityFilter.length > 0 || categoryFilter.length > 0 || tag) && (
                <button
                  type="button"
                  className="text-xs text-paper-faint underline-offset-2 hover:text-paper hover:underline"
                  onClick={() => {
                    setPriorityFilter([]);
                    setCategoryFilter([]);
                    setTag(null);
                  }}
                >
                  Hapus filter
                </button>
              )}
            </div>
            {(priorityChips.length > 1 || categoryChips.length > 1) && (
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter">
                {priorityChips.length > 1 &&
                  priorityChips.map((p) => (
                    <FilterChip
                      key={p}
                      active={priorityFilter.includes(p)}
                      onClick={() => setPriorityFilter(toggle(priorityFilter, p))}
                    >
                      <PriorityMark priority={p} className="text-[0px]" />
                      {p}
                    </FilterChip>
                  ))}
                {priorityChips.length > 1 && categoryChips.length > 1 && (
                  <span aria-hidden className="mx-1 h-4 w-px bg-rule-strong" />
                )}
                {categoryChips.length > 1 &&
                  categoryChips.map((c) => (
                    <FilterChip
                      key={c.key}
                      active={categoryFilter.includes(c.key)}
                      onClick={() => setCategoryFilter(toggle(categoryFilter, c.key))}
                    >
                      {c.color ? (
                        <CategoryDot category={{ color: c.color }} />
                      ) : (
                        <span aria-hidden className="inline-block size-2 rounded-full border border-paper-faint" />
                      )}
                      {c.label}
                    </FilterChip>
                  ))}
              </div>
            )}
            {tags.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {tags.map((t) => (
                  <TagChip key={t} tag={t} active={tag === t} onClick={() => setTag(tag === t ? null : t)} />
                ))}
              </div>
            )}
          </div>
        )}

        {error && (
          <p role="alert" className="mt-4 rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">
            {error}
          </p>
        )}

        {notes === null && !error && (
          <div className="mt-5 space-y-3" aria-label="Memuat">
            {[0, 1].map((i) => (
              <div key={i} className="h-36 animate-pulse rounded-lg bg-ink-card" />
            ))}
          </div>
        )}

        {notes !== null && open.length === 0 && (
          <div className="mt-6 rounded-lg border border-dashed border-rule-strong px-5 py-10 text-center">
            <p className="text-paper">Tidak ada to-do yang terbuka.</p>
            <p className="mt-1 text-sm text-paper-dim">Tempel request dari chat atau rapat, AI akan menyusunnya jadi to-do.</p>
            <button className="btn-primary mt-5" onClick={() => emit(OPEN_CAPTURE)}>
              Catat request
            </button>
          </div>
        )}

        {open.length > 0 && visible.length === 0 && (
          <p className="mt-6 text-sm text-paper-dim">Tidak ada to-do yang cocok dengan pencarian atau filter ini.</p>
        )}

        <div className="mt-5 space-y-5">
          {groups.map((group) => {
            const isCollapsed = collapsed.includes(group.key);
            return (
              <section key={group.key} aria-label={groupBy === "none" ? undefined : group.label}>
                {groupBy !== "none" && (
                  <button
                    type="button"
                    aria-expanded={!isCollapsed}
                    onClick={() => setCollapsed(toggle(collapsed, group.key))}
                    className="mb-2 flex w-full items-center gap-2 border-b border-rule pb-1.5 text-left text-sm text-paper-dim hover:text-paper"
                  >
                    <IconChevron className={`size-3.5 transition-transform ${isCollapsed ? "" : "rotate-90"}`} />
                    {group.priority && <PriorityMark priority={group.priority} className="text-[0px]" />}
                    {group.color && <CategoryDot category={{ color: group.color }} />}
                    {groupBy === "category" && !group.color && (
                      <span aria-hidden className="inline-block size-2 rounded-full border border-paper-faint" />
                    )}
                    <span className="font-medium">{group.label}</span>
                    <span className="text-xs tabular-nums text-paper-faint">{group.todos.length}</span>
                  </button>
                )}
                {!isCollapsed && (
                  <div className="space-y-3">
                    {group.todos.map((todo) => (
                      <TaskCard
                        key={todo.id}
                        todo={todo}
                        next={todo.id === nextId}
                        categories={categories}
                        onPatch={(patch) => patchTodo(todo, patch)}
                        onSave={(fields) => updateTodo(todo, fields)}
                        onDelete={() => void deleteTodo(todo)}
                        onTagClick={(t) => setTag(t)}
                      />
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      </section>

      {/* Side column */}
      <div className="space-y-6">
        <section className="panel p-5" aria-labelledby="today-title">
          <div className="flex items-center justify-between gap-3">
            <h2 id="today-title" className="text-lg font-semibold text-paper">
              Hari ini
            </h2>
            <CopySummaryButton notes={all} disabled={notes === null} />
          </div>
          <div className="mt-4 grid grid-cols-3 divide-x divide-rule rounded-lg border border-rule bg-ink-card">
            {[
              { value: doneToday, label: "selesai" },
              { value: open.length, label: "masih terbuka" },
              { value: urgent, label: "urgent", tone: urgent > 0 ? "text-urgent" : "" },
            ].map((s) => (
              <div key={s.label} className="px-4 py-3">
                <div className={`text-2xl font-semibold tabular-nums text-paper ${s.tone ?? ""}`}>{s.value}</div>
                <div className="text-xs text-paper-faint">{s.label}</div>
              </div>
            ))}
          </div>
        </section>

        {unplanned.length > 0 && (
          <section className="panel border-warn/40 p-5" aria-labelledby="unplanned-title">
            <h2 id="unplanned-title" className="font-semibold text-paper">
              Belum dirapikan AI
            </h2>
            <p className="mt-0.5 text-xs text-paper-faint">Teksnya sudah tersimpan. Rapikan kapan saja.</p>
            <ul className="mt-3 space-y-2">
              {unplanned.map((n) => (
                <li key={n.id} className="rounded-lg border border-rule bg-ink-card p-3">
                  <p className="line-clamp-2 whitespace-pre-line font-mono text-xs leading-5 text-paper-dim">{n.raw_text}</p>
                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <span className="text-xs text-paper-faint">{formatWhen(n.created_at)}</span>
                    <div className="flex gap-1">
                      <button className="btn-danger btn-sm" onClick={() => void deleteNote(n)}>
                        Hapus
                      </button>
                      <Link href={`/notes/${n.id}`} className="btn-primary btn-sm py-1">
                        Rapikan
                      </Link>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        {questions.length > 0 && (
          <section className="panel p-5" aria-labelledby="questions-title">
            <h2 id="questions-title" className="font-semibold text-paper">
              Perlu ditanyakan
            </h2>
            <ul className="mt-3 space-y-2">
              {questions.map(({ q, noteId }, i) => (
                <li key={i}>
                  <Link
                    href={`/notes/${noteId}`}
                    className="block rounded-lg border border-rule bg-ink-card px-3 py-2.5 text-sm text-paper-dim hover:border-rule-strong hover:text-paper"
                  >
                    {q}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="panel p-5" aria-labelledby="done-title">
          <h2 id="done-title" className="font-semibold text-paper">
            Selesai hari ini dan kemarin
          </h2>
          {done.length === 0 ? (
            <p className="mt-2 text-sm text-paper-faint">Belum ada yang selesai.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {done.map((t) => (
                <li key={t.id} className="rounded-lg border border-rule bg-ink-card px-3 py-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-medium text-paper">{t.title}</p>
                    <button
                      className="btn-ghost btn-sm shrink-0"
                      onClick={() => patchTodo(t, toggleTodo(t))}
                      title="Buka lagi to-do ini"
                    >
                      Buka lagi
                    </button>
                  </div>
                  <div className="mt-1.5 flex items-center gap-2 text-xs">
                    <span className="rounded border border-ok/40 bg-ok/10 px-1.5 py-px font-medium text-ok">Selesai</span>
                    <span className="text-paper-faint">
                      {isToday(t.done_at!) ? "hari ini" : "kemarin"} {formatTime(t.done_at!)}
                    </span>
                    {t.requester && <span className="truncate text-paper-faint">untuk {t.requester}</span>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

/** Copies the plain-text daily summary (F6) to the clipboard. */
function CopySummaryButton({ notes, disabled }: { notes: Note[]; disabled: boolean }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  async function copy() {
    try {
      await navigator.clipboard.writeText(buildSummary(notes));
      setState("copied");
    } catch {
      setState("failed");
    }
    setTimeout(() => setState("idle"), 2000);
  }

  return (
    <button className="btn-outline btn-sm py-1" onClick={() => void copy()} disabled={disabled} aria-live="polite">
      {state === "copied" ? "Tersalin" : state === "failed" ? "Gagal menyalin" : "Salin rangkuman"}
    </button>
  );
}

function FilterChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs transition-colors ${
        active
          ? "border-accent bg-accent/20 text-accent-soft"
          : "border-rule-strong text-paper-dim hover:border-paper-faint hover:text-paper"
      }`}
    >
      {children}
    </button>
  );
}
