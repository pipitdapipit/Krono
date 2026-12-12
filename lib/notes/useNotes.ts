"use client";

import { useCallback, useEffect, useState } from "react";
import { emit, NOTES_CHANGED } from "@/lib/events";
import { getSupabase } from "@/lib/supabase/client";
import type { Note, Todo, TodoPatch } from "./logic";

export type TodoEdit = Pick<Todo, "title" | "requester" | "priority" | "tags" | "steps" | "done_at" | "category_id">;

/** Loads every note with its to-dos and keeps it fresh; RLS limits rows to the user. */
export function useNotes() {
  const [notes, setNotes] = useState<Note[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data, error: loadError } = await getSupabase()
      .from("notes")
      .select("id, kind, raw_text, summary, questions, created_at, todos(*)")
      .order("created_at", { ascending: false });
    if (loadError) setError(loadError.message);
    else {
      setError(null);
      setNotes(data as Note[]);
    }
  }, []);

  useEffect(() => {
    // Runs again whenever the route becomes visible (Activity), keeping the list fresh.
    void load(); // eslint-disable-line react-hooks/set-state-in-effect -- fetch on mount
    window.addEventListener(NOTES_CHANGED, load);
    return () => window.removeEventListener(NOTES_CHANGED, load);
  }, [load]);

  const patchTodo = useCallback(async (todo: Todo, patch: TodoPatch) => {
    const apply = (values: TodoPatch) =>
      setNotes(
        (prev) =>
          prev?.map((n) =>
            n.id === todo.note_id
              ? { ...n, todos: n.todos.map((t) => (t.id === todo.id ? { ...t, ...values } : t)) }
              : n,
          ) ?? prev,
      );
    apply(patch);
    const { error: saveError } = await getSupabase().from("todos").update(patch).eq("id", todo.id);
    if (saveError) {
      apply({ steps: todo.steps, done_at: todo.done_at });
      setError(`Centang tidak tersimpan: ${saveError.message}`);
    }
  }, []);

  const deleteNote = useCallback(async (note: Pick<Note, "id">) => {
    if (!window.confirm("Hapus catatan ini beserta semua to-do-nya?")) return;
    const supabase = getSupabase();
    const { error: todoError } = await supabase.from("todos").delete().eq("note_id", note.id);
    const { error: noteError } = todoError
      ? { error: todoError }
      : await supabase.from("notes").delete().eq("id", note.id);
    if (noteError) setError(`Catatan tidak terhapus: ${noteError.message}`);
    else emit(NOTES_CHANGED);
  }, []);

  /** Saves edited fields of a to-do; resolves to false when the save failed. */
  const updateTodo = useCallback(async (todo: Todo, fields: TodoEdit): Promise<boolean> => {
    const { error: saveError } = await getSupabase().from("todos").update(fields).eq("id", todo.id);
    if (saveError) {
      setError(`Perubahan tidak tersimpan: ${saveError.message}`);
      return false;
    }
    setNotes(
      (prev) =>
        prev?.map((n) =>
          n.id === todo.note_id
            ? { ...n, todos: n.todos.map((t) => (t.id === todo.id ? { ...t, ...fields } : t)) }
            : n,
        ) ?? prev,
    );
    return true;
  }, []);

  /**
   * Deletes one to-do. When it is the note's last one the note goes too,
   * otherwise it would reappear as "belum dirapikan".
   */
  const deleteTodo = useCallback(
    async (todo: Todo) => {
      const note = notes?.find((n) => n.id === todo.note_id);
      const isLast = note ? note.todos.length === 1 : false;
      const message = isLast
        ? "Hapus to-do ini? Ini to-do terakhir dari catatannya, jadi catatannya ikut terhapus."
        : "Hapus to-do ini?";
      if (!window.confirm(message)) return;
      const supabase = getSupabase();
      const { error: todoError } = await supabase.from("todos").delete().eq("id", todo.id);
      const { error: noteError } =
        todoError || !isLast || !note
          ? { error: todoError }
          : await supabase.from("notes").delete().eq("id", note.id);
      if (noteError) setError(`To-do tidak terhapus: ${noteError.message}`);
      else emit(NOTES_CHANGED);
    },
    [notes],
  );

  return { notes, error, patchTodo, deleteNote, updateTodo, deleteTodo };
}
