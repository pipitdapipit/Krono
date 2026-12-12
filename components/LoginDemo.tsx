"use client";

import { useEffect, useState } from "react";
import type { Priority } from "@/lib/plan/schema";
import { IconSparkle } from "./icons";
import { PriorityChip } from "./ui";

const LINES = [
  "Rina: tolong siapkan slide buat Kamis",
  "bayar tagihan listrik, jatuh tempo besok",
  "beli kado ulang tahun Ibu",
  "slide Rina tambah grafik penjualan ya",
];

const TODOS: { priority: Priority; title: string; requester: string | null; lines: number[] }[] = [
  { priority: "Urgent", title: "Bayar tagihan listrik", requester: null, lines: [2] },
  { priority: "High", title: "Siapkan slide presentasi Kamis", requester: "Rina", lines: [1, 4] },
  { priority: "Low", title: "Beli kado ulang tahun Ibu", requester: null, lines: [3] },
];

const TOTAL_CHARS = LINES.reduce((n, l) => n + l.length, 0);
/** Character offset at which each line starts in the typing sequence. */
const LINE_STARTS = LINES.map((_, i) => LINES.slice(0, i).reduce((n, l) => n + l.length, 0));

type Phase = "typing" | "thinking" | "result";

/**
 * Looping demo of what Krono does: messy lines are typed in, then turn into
 * ordered to-dos that point back to the lines they came from.
 */
export function LoginDemo() {
  const [chars, setChars] = useState(TOTAL_CHARS);
  const [phase, setPhase] = useState<Phase>("result");
  const [shown, setShown] = useState(TODOS.length);
  const [active, setActive] = useState(0);

  useEffect(() => {
    // Static final frame for people who prefer less motion (also the server render).
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let cancelled = false;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const at = (ms: number, fn: () => void) => timers.push(setTimeout(() => !cancelled && fn(), ms));

    function run() {
      setPhase("typing");
      setChars(0);
      setShown(0);
      setActive(0);
      let t = 400;
      for (let c = 1; c <= TOTAL_CHARS; c++) {
        t += 22 + (c % 7 === 0 ? 40 : 0);
        at(t, () => setChars(c));
      }
      at((t += 500), () => setPhase("thinking"));
      at((t += 1100), () => setPhase("result"));
      TODOS.forEach((_, i) => at(t + i * 260, () => setShown(i + 1)));
      t += TODOS.length * 260 + 600;
      [1, 2, 0].forEach((card, i) => at(t + i * 1500, () => setActive(card)));
      at(t + 3 * 1500 + 800, run);
    }

    run();
    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
  }, []);

  // How much of each line is typed so far.
  const typed = LINES.map((line, i) => {
    const before = LINE_STARTS[i];
    return line.slice(0, Math.max(0, Math.min(line.length, chars - before)));
  });
  const caretLine = typed.findIndex((t, i) => t.length < LINES[i].length);
  const litLines = phase === "result" && shown > active ? TODOS[active].lines : [];

  return (
    <div aria-hidden className="relative select-none">
      {/* Soft glow behind the demo */}
      <div className="pointer-events-none absolute -inset-16 -z-10 rounded-full bg-[radial-gradient(closest-side,rgb(99_102_241/0.22),transparent)] blur-2xl" />

      <div className="overflow-hidden rounded-xl border border-rule-strong bg-ink-raised/90 shadow-[0_30px_80px_-30px_rgb(0_0_0/0.8)] backdrop-blur">
        <div className="flex items-center gap-2 border-b border-rule px-4 py-2.5">
          <IconSparkle className="size-3.5 text-accent-soft" />
          <span className="text-xs text-paper-faint">Catat request</span>
          <span className="ml-auto flex gap-1.5">
            <span className="size-2 rounded-full bg-rule-strong" />
            <span className="size-2 rounded-full bg-rule-strong" />
            <span className="size-2 rounded-full bg-rule-strong" />
          </span>
        </div>

        <ol className="py-2 font-mono text-[12.5px] leading-6">
          {LINES.map((line, i) => {
            const n = i + 1;
            const lit = litLines.includes(n);
            return (
              <li
                key={n}
                className={`flex gap-3 border-l-2 pr-4 transition-colors duration-300 ${
                  lit ? "border-accent bg-accent/12 text-paper" : "border-transparent text-paper-dim"
                }`}
              >
                <span className={`w-7 shrink-0 text-right ${lit ? "text-accent-soft" : "text-paper-faint"}`}>{n}</span>
                <span className="whitespace-pre">
                  {typed[i]}
                  {phase === "typing" && caretLine === i && (
                    <span className="ml-px inline-block h-4 w-0.5 translate-y-0.75 animate-[krono-blink_1s_steps(1)_infinite] bg-accent-soft" />
                  )}
                </span>
              </li>
            );
          })}
        </ol>

        <div className="min-h-[13.25rem] border-t border-rule px-4 py-3">
          {phase === "thinking" && (
            <p className="flex items-center gap-2 text-xs text-accent-soft">
              <span className="size-1.5 animate-ping rounded-full bg-accent-soft" />
              AI menyusun to-do dari 4 baris...
            </p>
          )}
          {phase === "thinking" && (
            <div className="mt-3 space-y-2">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-11 animate-pulse rounded-lg border border-rule bg-ink-card"
                  style={{ animationDelay: `${i * 150}ms` }}
                />
              ))}
            </div>
          )}
          {phase === "typing" && <p className="text-xs text-paper-faint">Tempel apa saja, satu hal per baris.</p>}
          {phase === "result" && (
            <ul className="space-y-2">
              {TODOS.slice(0, shown).map((todo, i) => (
                <li
                  key={todo.title}
                  className={`animate-[krono-rise_400ms_ease-out] rounded-lg border px-3 py-2 transition-colors duration-300 ${
                    i === active ? "border-accent/70 bg-accent/8" : "border-rule bg-ink-card"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-xs tabular-nums text-paper-faint">{i + 1}</span>
                    <span className="min-w-0 flex-1 truncate text-sm font-medium text-paper">{todo.title}</span>
                    <PriorityChip priority={todo.priority} />
                  </div>
                  <div className="mt-0.5 flex items-center justify-between pl-4 text-[11px]">
                    <span className="text-paper-faint">{todo.requester ?? "requester belum diketahui"}</span>
                    <span className={`font-mono ${i === active ? "text-accent-soft" : "text-paper-faint"}`}>
                      {todo.lines.map((l) => `L${l}`).join(" ")}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
