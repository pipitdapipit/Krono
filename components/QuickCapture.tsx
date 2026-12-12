"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { emit, NOTES_CHANGED, OPEN_CAPTURE } from "@/lib/events";
import type { Category } from "@/lib/categories";
import { numberLines, todosFromLines } from "@/lib/plan/lines";
import { getSupabase } from "@/lib/supabase/client";

const BACKUP_KEY = "krono:capture-backup";

/**
 * Global Ctrl+K dialog. The raw text is saved to the database before any AI
 * call, and mirrored to localStorage until that save succeeds, so input is
 * never lost.
 */
export function QuickCapture() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);

  const show = useCallback(() => {
    if (window.location.pathname === "/login") return;
    setText((current) => current || localStorage.getItem(BACKUP_KEY) || "");
    setError(null);
    setOpen(true);
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        show();
      }
    }
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_CAPTURE, show);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_CAPTURE, show);
    };
  }, [show]);

  useEffect(() => {
    if (open) textareaRef.current?.focus();
  }, [open]);

  function update(value: string) {
    setText(value);
    if (value.trim()) localStorage.setItem(BACKUP_KEY, value);
    else localStorage.removeItem(BACKUP_KEY);
  }

  /**
   * Saves the raw text first, always. With the AI, the preview opens next;
   * without it, every line becomes a to-do right away and no tokens are used.
   */
  async function save(useAi: boolean) {
    const raw = text.replace(/\s+$/, "");
    if (!raw.trim() || busy) return;
    setBusy(true);
    setError(null);
    const supabase = getSupabase();
    const { data, error: insertError } = await supabase
      .from("notes")
      .insert({ raw_text: raw })
      .select("id")
      .single();
    if (insertError || !data) {
      setBusy(false);
      setError(`Gagal menyimpan: ${insertError?.message ?? "tidak diketahui"}. Teks masih ada di sini.`);
      return;
    }

    // The note exists from here on; if making to-dos fails it simply shows as "belum dirapikan".
    let planError: string | null = null;
    if (!useAi) {
      // Read lazily: only this path needs categories, for "[SAP] ..." prefixes.
      const { data: categories } = await supabase.from("categories").select("id, name, color, sort_order");
      const { error: rpcError } = await supabase.rpc("save_plan", {
        p_note_id: data.id,
        p_summary: null,
        p_questions: [],
        p_todos: todosFromLines(raw, (categories ?? []) as Category[]),
      });
      planError = rpcError?.message ?? null;
    }

    setBusy(false);
    localStorage.removeItem(BACKUP_KEY);
    setText("");
    setOpen(false);
    emit(NOTES_CHANGED);
    if (useAi) router.push(`/notes/${data.id}`);
    else {
      if (planError) window.alert(`Teks tersimpan, tapi to-do belum dibuat: ${planError}`);
      router.push("/");
    }
  }

  if (!open) return null;

  const lines = text.split("\n");
  const itemCount = numberLines(text).required.length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-ink-sunk/80 p-4 pt-[10vh] backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) setOpen(false);
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="capture-title"
        className="w-full max-w-2xl overflow-hidden rounded-[7px] border border-rule-strong bg-ink-raised shadow-[0_24px_60px_-12px_rgb(0_0_0/0.6)]"
      >
        <div className="flex items-baseline justify-between gap-4 px-5 pb-2 pt-4">
          <h2 id="capture-title" className="text-[15px] font-medium text-paper">
            Apa yang barusan masuk?
          </h2>
          <span className="text-xs text-paper-faint">Satu hal per baris. Berantakan juga tidak apa-apa.</span>
        </div>

        <div className="mx-5 flex max-h-[50vh] min-h-56 overflow-hidden rounded-[5px] border border-rule bg-ink-sunk focus-within:border-accent">
          <div
            ref={gutterRef}
            aria-hidden
            className="shrink-0 select-none overflow-hidden border-r border-rule py-3 font-mono text-[13px] leading-6 text-paper-faint"
          >
            {lines.map((_, i) => (
              <div key={i} className="w-10 pr-2.5 text-right">
                {i + 1}
              </div>
            ))}
          </div>
          <textarea
            ref={textareaRef}
            value={text}
            wrap="off"
            onChange={(e) => update(e.target.value)}
            onScroll={(e) => {
              if (gutterRef.current) gutterRef.current.scrollTop = e.currentTarget.scrollTop;
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape" && !busy) setOpen(false);
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                void save(!e.shiftKey);
              }
            }}
            aria-label="Isi catatan"
            placeholder={"Pak Budi (Finance): upload ZFBCJ error, user ga bisa close\nreport aging jasper lambat kalau filter per bulan\nbackup db staging sebelum Jumat"}
            className="block min-w-0 flex-1 resize-none overflow-auto bg-transparent px-3 py-3 font-mono text-[13px] leading-6 text-paper placeholder:text-paper-faint/70 focus:outline-none"
          />
        </div>

        {error && (
          <p role="alert" className="mx-5 mt-3 text-sm text-danger">
            {error}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
          <span className="text-xs text-paper-faint">
            {itemCount > 0
              ? `${itemCount} baris, tersimpan dulu sebelum apa pun`
              : "Tanpa AI: awali baris dengan [SAP] untuk memberi kategori"}
          </span>
          <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
            <button className="btn-ghost" onClick={() => setOpen(false)} disabled={busy}>
              Tutup <kbd>Esc</kbd>
            </button>
            <button
              className="btn-outline"
              onClick={() => void save(false)}
              disabled={busy || !text.trim()}
              title="Satu baris jadi satu to-do, tanpa memanggil AI. Awali baris dengan [SAP] atau #sap untuk langsung memberi kategori. Shortcut: Ctrl+Shift+Enter"
            >
              Simpan tanpa AI
            </button>
            <button className="btn-primary" onClick={() => void save(true)} disabled={busy || !text.trim()}>
              {busy ? "Menyimpan..." : "Rapikan dengan AI"}
              {!busy && <kbd className="border-accent-ink/40 font-medium text-accent-ink">Ctrl Enter</kbd>}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
