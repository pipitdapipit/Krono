"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthFrame, FormMessage } from "@/components/AuthFrame";
import { getSupabase } from "@/lib/supabase/client";

const MIN_LENGTH = 6;

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < MIN_LENGTH) {
      setError(`Password minimal ${MIN_LENGTH} karakter.`);
      return;
    }
    if (password !== confirm) {
      setError("Kedua password tidak sama. Ketik ulang.");
      return;
    }
    setBusy(true);
    const { error: updateError } = await getSupabase().auth.updateUser({ password });
    setBusy(false);
    if (updateError) {
      setError(
        updateError.code === "same_password"
          ? "Password baru harus berbeda dari password lama."
          : `Password tidak tersimpan: ${updateError.message}`,
      );
      return;
    }
    setDone(true);
    setTimeout(() => {
      router.replace("/");
      router.refresh();
    }, 1200);
  }

  return (
    <AuthFrame title="Buat password baru" subtitle="Setelah disimpan, Anda langsung masuk ke Krono.">
      {done ? (
        <FormMessage kind="info">Password sudah diganti. Membuka to-do Anda...</FormMessage>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          {error && <FormMessage kind="error">{error}</FormMessage>}
          <label className="block">
            <span className="mb-1 block text-sm text-paper-dim">Password baru</span>
            <input
              className="field"
              type="password"
              autoComplete="new-password"
              minLength={MIN_LENGTH}
              required
              autoFocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm text-paper-dim">Ulangi password baru</span>
            <input
              className="field"
              type="password"
              autoComplete="new-password"
              minLength={MIN_LENGTH}
              required
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </label>
          <button className="btn-primary w-full py-2" disabled={busy}>
            {busy ? "Menyimpan..." : "Simpan password"}
          </button>
        </form>
      )}
    </AuthFrame>
  );
}
