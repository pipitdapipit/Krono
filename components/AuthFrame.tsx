import Link from "next/link";
import type { ReactNode } from "react";
import { AuthBackdrop } from "./AuthBackdrop";
import { IconLogo } from "./icons";

/** Narrow centred frame for the forgot-password and reset pages. */
export function AuthFrame({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <main className="relative isolate flex flex-1 items-center justify-center overflow-hidden p-6">
      <AuthBackdrop />
      <div className="w-full max-w-sm">
        <Link href="/login" className="mb-8 flex items-center gap-2.5 text-paper">
          <IconLogo className="size-6 text-accent-soft" />
          <span className="text-[17px] font-semibold tracking-tight">Krono</span>
        </Link>
        <div className="panel p-6">
          <h1 className="text-xl font-semibold text-paper">{title}</h1>
          <p className="mt-1 text-sm text-paper-dim">{subtitle}</p>
          <div className="mt-6">{children}</div>
        </div>
      </div>
    </main>
  );
}

export function FormMessage({ kind, children }: { kind: "error" | "info"; children: ReactNode }) {
  return (
    <p
      role={kind === "error" ? "alert" : "status"}
      className={`rounded-md border px-3 py-2 text-sm ${
        kind === "error" ? "border-danger/40 bg-danger/10 text-danger" : "border-accent/40 bg-accent/10 text-accent-soft"
      }`}
    >
      {children}
    </p>
  );
}
