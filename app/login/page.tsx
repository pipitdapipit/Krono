"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AuthBackdrop } from "@/components/AuthBackdrop";
import { IconLogo } from "@/components/icons";
import { LoginDemo } from "@/components/LoginDemo";
import { PasswordInput } from "@/components/PasswordInput";
import { getSupabase, setRememberMe } from "@/lib/supabase/client";

const VERIFY_MESSAGES: Record<string, { kind: "error" | "info"; text: string }> = {
  done: { kind: "info", text: "Email sudah terverifikasi. Silakan masuk." },
  link: {
    kind: "error",
    text: "Link verifikasi tidak berlaku atau sudah kedaluwarsa. Coba masuk; kalau akun belum aktif, daftar ulang untuk mendapat link baru.",
  },
};

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "error" | "info"; text: string } | null>(null);

  useEffect(() => {
    // Set by /auth/confirm after a sign-up link; read without a Suspense boundary.
    const status = new URLSearchParams(window.location.search).get("verify");
    if (status && VERIFY_MESSAGES[status]) setMessage(VERIFY_MESSAGES[status]); // eslint-disable-line react-hooks/set-state-in-effect -- read URL once
  }, []);

  useEffect(
    // The page stays mounted (hidden) after navigating away; empty the form
    // so it is blank when the visitor comes back.
    () => () => {
      setEmail("");
      setPassword("");
      setMessage(null);
      setMode("signin");
      setRemember(false);
    },
    [],
  );

  function switchMode() {
    setMode(mode === "signin" ? "signup" : "signin");
    setEmail("");
    setPassword("");
    setMessage(null);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    // Before signing in, so the session cookies are written with the right lifetime.
    setRememberMe(remember);
    const supabase = getSupabase();
    const { data, error } =
      mode === "signin"
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({
            email,
            password,
            options: { emailRedirectTo: `${window.location.origin}/auth/confirm?flow=signup&next=/` },
          });
    setBusy(false);
    if (error) {
      setMessage({ kind: "error", text: error.message });
      return;
    }
    if (!data.session) {
      setMessage({
        kind: "info",
        text: "Akun dibuat. Cek email dan klik link verifikasinya; Anda akan langsung masuk ke Krono.",
      });
      setMode("signin");
      setPassword("");
      return;
    }
    router.replace("/");
    router.refresh();
  }

  return (
    <main className="relative isolate flex flex-1 items-center justify-center overflow-hidden p-6">
      <AuthBackdrop />
      <div className="grid w-full max-w-5xl items-center gap-14 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="hidden lg:block">
          <h2 className="max-w-md text-[28px] font-semibold leading-tight tracking-tight text-paper">
            Tempel request yang berantakan, dapat to-do yang berurutan.
          </h2>
          <p className="mt-3 max-w-md text-paper-dim">
            Setiap to-do menunjuk ke baris asalnya, jadi tidak ada permintaan yang terlewat.
          </p>
          <div className="mt-8 max-w-lg">
            <LoginDemo />
          </div>
        </div>

        <form onSubmit={submit} className="panel mx-auto w-full max-w-sm space-y-4 p-7 lg:max-w-none shadow-[0_30px_80px_-40px_rgb(0_0_0/0.9)]">
          <div className="mb-6">
            <div className="mb-6 flex items-center gap-2.5 text-paper">
              <IconLogo className="size-6 text-accent-soft" />
              <span className="text-[17px] font-semibold tracking-tight">Krono</span>
            </div>
            <h1 className="text-xl font-semibold text-paper">{mode === "signin" ? "Masuk" : "Buat akun"}</h1>
            <p className="mt-1 text-sm text-paper-dim">
              {mode === "signin"
                ? "Lanjutkan to-do dari request chat dan rapat."
                : "Satu akun untuk catatan kerja pribadi Anda."}
            </p>
          </div>
          <label className="block">
            <span className="mb-1 block text-sm text-paper-dim">Email</span>
            <input
              className="field"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label className="block">
            <span className="mb-1 flex items-baseline justify-between text-sm text-paper-dim">
              Password
              {mode === "signin" && (
                <Link href="/forgot-password" className="text-xs text-accent-soft hover:underline">
                  Lupa password?
                </Link>
              )}
            </span>
            <PasswordInput
              autoComplete={mode === "signin" ? "current-password" : "new-password"}
              minLength={6}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <label
            className="flex cursor-pointer items-center gap-2 text-sm text-paper-dim"
            title="Tetap masuk setelah browser ditutup. Jangan dicentang di komputer bersama."
          >
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="size-4 shrink-0 cursor-pointer rounded accent-accent"
            />
            <span className="whitespace-nowrap">Ingat saya</span>
            <span className="truncate text-xs text-paper-faint">tetap masuk di perangkat ini</span>
          </label>
          {message && (
            <p role={message.kind === "error" ? "alert" : "status"} className={message.kind === "error" ? "text-sm text-danger" : "text-sm text-accent"}>
              {message.text}
            </p>
          )}
          <button className="btn-primary w-full py-2" disabled={busy}>
            {busy ? "Memproses..." : mode === "signin" ? "Masuk" : "Buat akun"}
          </button>
          <button
            type="button"
            className="w-full text-center text-sm text-paper-faint hover:text-paper"
            onClick={switchMode}
          >
            {mode === "signin" ? "Belum punya akun? Buat akun" : "Sudah punya akun? Masuk"}
          </button>
        </form>
      </div>
    </main>
  );
}
