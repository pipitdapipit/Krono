"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AuthFrame, FormMessage } from "@/components/AuthFrame";
import { getSupabase } from "@/lib/supabase/client";

const LINK_ERRORS: Record<string, string> = {
  link: "Link reset tidak berlaku atau sudah kedaluwarsa. Minta link baru di bawah, lalu buka dari browser yang sama.",
  expired: "Sesi reset sudah habis. Minta link baru di bawah.",
};

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Read ?error= set by /auth/confirm or the proxy, without a Suspense boundary.
    const code = new URLSearchParams(window.location.search).get("error");
    if (code && LINK_ERRORS[code]) setError(LINK_ERRORS[code]); // eslint-disable-line react-hooks/set-state-in-effect -- read URL once
  }, []);

  useEffect(
    // Stays mounted (hidden) after navigating away; start blank next time.
    () => () => {
      setEmail("");
      setSentTo(null);
      setError(null);
    },
    [],
  );

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const redirectTo = `${window.location.origin}/auth/confirm?flow=recovery&next=/reset-password`;
    const { error: sendError } = await getSupabase().auth.resetPasswordForEmail(email.trim(), { redirectTo });
    setBusy(false);
    if (sendError) {
      setError(
        sendError.status === 429
          ? "Terlalu banyak permintaan. Tunggu beberapa menit, lalu coba lagi."
          : `Email tidak terkirim: ${sendError.message}`,
      );
      return;
    }
    setSentTo(email.trim());
  }

  if (sentTo) {
    return (
      <AuthFrame title="Cek email Anda" subtitle={`Kalau ${sentTo} terdaftar, link untuk mengganti password sudah dikirim ke sana.`}>
        <ul className="space-y-1.5 text-sm text-paper-dim">
          <li>Buka link itu di browser ini juga, supaya bisa langsung mengganti password.</li>
          <li>Link hanya berlaku sebentar. Cek folder spam kalau tidak muncul dalam beberapa menit.</li>
        </ul>
        <div className="mt-6 flex items-center justify-between gap-3">
          <button className="btn-ghost -ml-3" onClick={() => setSentTo(null)}>
            Kirim ulang
          </button>
          <Link href="/login" className="btn-outline">
            Kembali ke halaman masuk
          </Link>
        </div>
      </AuthFrame>
    );
  }

  return (
    <AuthFrame title="Lupa password" subtitle="Masukkan email akun Anda. Kami kirim link untuk membuat password baru.">
      <form onSubmit={submit} className="space-y-4">
        {error && <FormMessage kind="error">{error}</FormMessage>}
        <label className="block">
          <span className="mb-1 block text-sm text-paper-dim">Email</span>
          <input
            className="field"
            type="email"
            autoComplete="email"
            required
            autoFocus
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <button className="btn-primary w-full py-2" disabled={busy}>
          {busy ? "Mengirim..." : "Kirim link reset"}
        </button>
        <Link href="/login" className="block text-center text-sm text-paper-faint hover:text-paper">
          Ingat password? Masuk
        </Link>
      </form>
    </AuthFrame>
  );
}
