"use client";

import { useCallback, useEffect, useState } from "react";
import { type Category, type CategoryColor, sortCategories } from "@/lib/categories";
import { CATEGORIES_CHANGED, emit, NOTES_CHANGED } from "@/lib/events";
import { getSupabase } from "@/lib/supabase/client";

function friendly(message: string): string {
  if (/duplicate|unique/i.test(message)) return "Nama kategori itu sudah ada.";
  return message;
}

/** Loads the user's categories (RLS limits rows to the user) and edits them. */
export function useCategories() {
  const [categories, setCategories] = useState<Category[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data, error: loadError } = await getSupabase()
      .from("categories")
      .select("id, name, color, sort_order");
    if (loadError) setError(loadError.message);
    else {
      setError(null);
      setCategories(sortCategories(data as Category[]));
    }
  }, []);

  useEffect(() => {
    void load(); // eslint-disable-line react-hooks/set-state-in-effect -- fetch on mount
    window.addEventListener(CATEGORIES_CHANGED, load);
    return () => window.removeEventListener(CATEGORIES_CHANGED, load);
  }, [load]);

  const run = useCallback(async (op: PromiseLike<{ error: { message: string } | null }>) => {
    const { error: opError } = await op;
    if (opError) {
      setError(friendly(opError.message));
      return false;
    }
    setError(null);
    emit(CATEGORIES_CHANGED);
    return true;
  }, []);

  const addCategory = useCallback(
    (name: string, color: CategoryColor) => {
      const last = categories?.at(-1)?.sort_order ?? -1;
      return run(getSupabase().from("categories").insert({ name: name.trim(), color, sort_order: last + 1 }));
    },
    [categories, run],
  );

  const updateCategory = useCallback(
    (category: Category, fields: Partial<Pick<Category, "name" | "color">>) =>
      run(
        getSupabase()
          .from("categories")
          .update(fields.name !== undefined ? { ...fields, name: fields.name.trim() } : fields)
          .eq("id", category.id),
      ),
    [run],
  );

  /** Swaps a category with its neighbour; renumbers so sort_order stays unique. */
  const moveCategory = useCallback(
    async (category: Category, delta: number) => {
      if (!categories) return false;
      const list = [...categories];
      const i = list.findIndex((c) => c.id === category.id);
      const j = i + delta;
      if (i < 0 || j < 0 || j >= list.length) return false;
      [list[i], list[j]] = [list[j], list[i]];
      setCategories(list.map((c, k) => ({ ...c, sort_order: k })));
      const supabase = getSupabase();
      const results = await Promise.all(
        list.map((c, k) =>
          c.sort_order === k ? Promise.resolve({ error: null }) : supabase.from("categories").update({ sort_order: k }).eq("id", c.id),
        ),
      );
      const failed = results.find((r) => r.error);
      return run(Promise.resolve({ error: failed?.error ?? null }));
    },
    [categories, run],
  );

  const deleteCategory = useCallback(
    async (category: Category) => {
      if (
        !window.confirm(
          `Hapus kategori "${category.name}"? To-do di kategori ini tidak ikut terhapus, hanya menjadi "Tanpa kategori".`,
        )
      ) {
        return false;
      }
      const ok = await run(getSupabase().from("categories").delete().eq("id", category.id));
      if (ok) emit(NOTES_CHANGED);
      return ok;
    },
    [run],
  );

  return { categories, error, addCategory, updateCategory, moveCategory, deleteCategory };
}
