"use client";

import { type Category, COLOR_HEX } from "@/lib/categories";
import type { Priority } from "@/lib/plan/schema";

const PRIORITY_COLOR: Record<Priority, string> = {
  Urgent: "text-urgent",
  High: "text-high",
  Medium: "text-medium",
  Low: "text-low",
};

/** Priority as a filled square plus its name, so colour is never the only cue. */
export function PriorityMark({ priority, className = "" }: { priority: Priority; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${PRIORITY_COLOR[priority]} ${className}`}>
      <span aria-hidden className="size-2 rounded-[1px] bg-current" />
      {priority}
    </span>
  );
}

/** References to lines of the raw text, written the way an editor gutter would. */
export function LineRefs({ lines, className = "" }: { lines: number[]; className?: string }) {
  if (lines.length === 0) return null;
  return (
    <span className={`font-mono text-[11px] text-paper-faint ${className}`} title={`Dari baris ${lines.join(", ")}`}>
      {lines.map((n) => `L${n}`).join(" ")}
    </span>
  );
}

export function TagChip({ tag, active, onClick }: { tag: string; active?: boolean; onClick?: () => void }) {
  const cls = `rounded border px-1.5 py-px text-xs transition-colors ${
    active
      ? "border-accent bg-accent/20 text-accent-soft"
      : "border-rule-strong bg-ink-sunk text-paper-dim"
  } ${onClick && !active ? "hover:border-paper-faint hover:text-paper" : ""}`;
  return onClick ? (
    <button type="button" className={cls} onClick={onClick} aria-pressed={active}>
      {tag}
    </button>
  ) : (
    <span className={cls}>{tag}</span>
  );
}

const PRIORITY_CHIP: Record<Priority, string> = {
  Urgent: "border-urgent/40 bg-urgent/10 text-urgent",
  High: "border-high/40 bg-high/10 text-high",
  Medium: "border-medium/40 bg-medium/10 text-medium",
  Low: "border-low/40 bg-low/10 text-low",
};

/** Priority as a tinted chip, the same shape as a tag but coloured. */
export function PriorityChip({ priority }: { priority: Priority }) {
  return (
    <span className={`rounded border px-1.5 py-px text-xs font-medium ${PRIORITY_CHIP[priority]}`}>{priority}</span>
  );
}

const timeFormat = new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit" });
const shortDayFormat = new Intl.DateTimeFormat("id-ID", { weekday: "short", day: "numeric", month: "short" });
const dayFormat = new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long" });

export function formatTime(iso: string): string {
  return timeFormat.format(new Date(iso));
}

function startOfDay(d: Date): number {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

/** "Hari ini", "Kemarin", or a full date, for grouping the log by day. */
export function dayLabel(iso: string, now = new Date()): string {
  const diff = Math.round((startOfDay(now) - startOfDay(new Date(iso))) / 86_400_000);
  if (diff === 0) return "Hari ini";
  if (diff === 1) return "Kemarin";
  return dayFormat.format(new Date(iso));
}

/** "hari ini 21.02", "kemarin 09.15", or "Sab, 5 Des 21.02". */
export function formatWhen(iso: string, now = new Date()): string {
  const label = dayLabel(iso, now);
  if (label === "Hari ini") return `hari ini ${formatTime(iso)}`;
  if (label === "Kemarin") return `kemarin ${formatTime(iso)}`;
  return `${shortDayFormat.format(new Date(iso))} ${formatTime(iso)}`;
}

export function CategoryDot({ category, className = "" }: { category: Pick<Category, "color">; className?: string }) {
  return (
    <span
      aria-hidden
      className={`inline-block size-2 shrink-0 rounded-full ${className}`}
      style={{ backgroundColor: COLOR_HEX[category.color] }}
    />
  );
}

export function CategoryChip({ category }: { category: Category }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded border border-rule-strong bg-ink-sunk px-1.5 py-px text-xs text-paper-dim">
      <CategoryDot category={category} />
      {category.name}
    </span>
  );
}

/** Category picker; an unknown or missing id shows as "Tanpa kategori". */
export function CategorySelect({
  categories,
  value,
  onChange,
  className = "",
}: {
  categories: Category[];
  value: string | null;
  onChange: (id: string | null) => void;
  className?: string;
}) {
  const selected = categories.find((c) => c.id === value);
  return (
    <div className="relative">
      <select
        className={`field appearance-none py-1.5 pl-7 ${className}`}
        value={selected?.id ?? ""}
        onChange={(e) => onChange(e.target.value || null)}
      >
        <option value="">Tanpa kategori</option>
        {categories.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
      <span aria-hidden className="pointer-events-none absolute left-2.5 top-1/2 flex -translate-y-1/2">
        {selected ? (
          <CategoryDot category={selected} />
        ) : (
          <span className="inline-block size-2 rounded-full border border-paper-faint" />
        )}
      </span>
    </div>
  );
}
