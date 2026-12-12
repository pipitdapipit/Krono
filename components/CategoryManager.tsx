"use client";

import { useState } from "react";
import { type Category, CATEGORY_COLORS, type CategoryColor, COLOR_HEX } from "@/lib/categories";
import { useCategories } from "@/lib/notes/useCategories";
import { useNotes } from "@/lib/notes/useNotes";

export function CategoryManager() {
  const { categories, error, addCategory, updateCategory, moveCategory, deleteCategory } = useCategories();
  const { notes } = useNotes();
  const [name, setName] = useState("");
  const [color, setColor] = useState<CategoryColor>("sky");
  const [busy, setBusy] = useState(false);

  const openCount = new Map<string, number>();
  for (const t of notes?.flatMap((n) => n.todos) ?? []) {
    if (t.done_at === null && t.category_id) openCount.set(t.category_id, (openCount.get(t.category_id) ?? 0) + 1);
  }

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || busy) return;
    setBusy(true);
    if (await addCategory(name, color)) setName("");
    setBusy(false);
  }

  return (
    <main className="mx-auto w-full max-w-2xl">
      <section className="panel p-5">
        <h1 className="text-lg font-semibold text-paper">Kategori</h1>
        <p className="mt-1 text-sm text-paper-dim">
          Kelompok kerja Anda, misalnya modul atau sistem. AI memilih dari daftar ini saat merapikan, dan tanpa AI
          Anda bisa menulis <code className="rounded bg-ink-sunk px-1 font-mono text-[13px] text-paper">[SAP]</code>{" "}
          di awal baris.
        </p>

        <form onSubmit={add} className="mt-5 rounded-lg border border-rule bg-ink-card p-3">
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              className="field"
              value={name}
              maxLength={40}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nama kategori baru, mis. Finance"
              aria-label="Nama kategori baru"
            />
            <button className="btn-primary shrink-0" disabled={busy || !name.trim()}>
              Tambah
            </button>
          </div>
          <ColorPicker value={color} onChange={setColor} className="mt-3" />
        </form>

        {error && (
          <p role="alert" className="mt-4 rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">
            {error}
          </p>
        )}

        {categories === null && !error && (
          <div className="mt-5 space-y-2" aria-label="Memuat">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-12 animate-pulse rounded-lg bg-ink-card" />
            ))}
          </div>
        )}

        {categories?.length === 0 && (
          <p className="mt-6 rounded-lg border border-dashed border-rule-strong px-5 py-8 text-center text-sm text-paper-dim">
            Belum ada kategori. To-do tetap bisa disimpan sebagai &quot;Tanpa kategori&quot;.
          </p>
        )}

        {categories && categories.length > 0 && (
          <ul className="mt-5 divide-y divide-rule rounded-lg border border-rule">
            {categories.map((c, i) => (
              <CategoryRow
                key={c.id}
                category={c}
                count={openCount.get(c.id) ?? 0}
                first={i === 0}
                last={i === categories.length - 1}
                onRename={(n) => updateCategory(c, { name: n })}
                onColor={(col) => updateCategory(c, { color: col })}
                onMove={(d) => void moveCategory(c, d)}
                onDelete={() => void deleteCategory(c)}
              />
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}

function CategoryRow({
  category,
  count,
  first,
  last,
  onRename,
  onColor,
  onMove,
  onDelete,
}: {
  category: Category;
  count: number;
  first: boolean;
  last: boolean;
  onRename: (name: string) => Promise<boolean>;
  onColor: (color: CategoryColor) => Promise<boolean>;
  onMove: (delta: number) => void;
  onDelete: () => void;
}) {
  const [name, setName] = useState(category.name);
  const [picking, setPicking] = useState(false);

  async function commit() {
    const next = name.trim();
    if (!next) setName(category.name);
    else if (next !== category.name && !(await onRename(next))) setName(category.name);
  }

  return (
    <li className="px-3 py-2.5">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setPicking(!picking)}
          aria-expanded={picking}
          aria-label={`Ganti warna ${category.name}`}
          className="grid size-7 shrink-0 place-items-center rounded-md hover:bg-ink-card"
        >
          <span className="size-3 rounded-full" style={{ backgroundColor: COLOR_HEX[category.color] }} />
        </button>
        <input
          className="field border-transparent bg-transparent px-2 py-1 hover:border-rule focus:bg-ink-sunk"
          value={name}
          maxLength={40}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => void commit()}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
            if (e.key === "Escape") {
              setName(category.name);
              e.currentTarget.blur();
            }
          }}
          aria-label={`Nama kategori ${category.name}`}
        />
        <span className="hidden shrink-0 text-xs tabular-nums text-paper-faint sm:inline" title="To-do terbuka">
          {count} terbuka
        </span>
        <div className="flex shrink-0">
          <button className="btn-ghost btn-sm" onClick={() => onMove(-1)} disabled={first} aria-label="Naikkan">
            ↑
          </button>
          <button className="btn-ghost btn-sm" onClick={() => onMove(1)} disabled={last} aria-label="Turunkan">
            ↓
          </button>
          <button className="btn-danger btn-sm" onClick={onDelete} aria-label={`Hapus kategori ${category.name}`}>
            Hapus
          </button>
        </div>
      </div>
      {picking && (
        <ColorPicker
          value={category.color}
          onChange={(col) => {
            void onColor(col);
            setPicking(false);
          }}
          className="mt-2 pl-9"
        />
      )}
    </li>
  );
}

function ColorPicker({
  value,
  onChange,
  className = "",
}: {
  value: CategoryColor;
  onChange: (color: CategoryColor) => void;
  className?: string;
}) {
  return (
    <div role="radiogroup" aria-label="Warna" className={`flex flex-wrap gap-1.5 ${className}`}>
      {CATEGORY_COLORS.map((c) => (
        <button
          key={c}
          type="button"
          role="radio"
          aria-checked={value === c}
          aria-label={c}
          title={c}
          onClick={() => onChange(c)}
          className={`grid size-6 place-items-center rounded-full border transition-colors ${
            value === c ? "border-paper" : "border-transparent hover:border-rule-strong"
          }`}
        >
          <span className="size-3.5 rounded-full" style={{ backgroundColor: COLOR_HEX[c] }} />
        </button>
      ))}
    </div>
  );
}
