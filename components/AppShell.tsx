"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { emit, OPEN_CAPTURE } from "@/lib/events";
import { getSupabase, setRememberMe } from "@/lib/supabase/client";
import { IconArchive, IconLogo, IconTag, IconLogout, IconMeeting, IconSparkle, IconTasks } from "./icons";

export type NavKey = "tasks" | "archive" | "categories" | "none";

const NAV = [
  { key: "tasks" as const, href: "/", label: "To-do", Icon: IconTasks },
  { key: "archive" as const, href: "/archive", label: "Arsip", Icon: IconArchive },
  { key: "categories" as const, href: "/categories", label: "Kategori", Icon: IconTag },
];

/** App frame: sidebar navigation, the capture bar, then the page. */
export function AppShell({ active, children }: { active: NavKey; children: ReactNode }) {
  const router = useRouter();

  async function signOut() {
    await getSupabase().auth.signOut();
    setRememberMe(false);
    router.replace("/login");
    router.refresh();
  }

  const navItem = (key: NavKey) =>
    `flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm transition-colors ${
      active === key ? "bg-ink-card text-paper" : "text-paper-dim hover:bg-ink-card/60 hover:text-paper"
    }`;

  return (
    <div className="flex min-h-screen w-full">
      <aside className="sticky top-0 hidden h-screen w-52 shrink-0 flex-col border-r border-rule bg-ink-sunk md:flex">
        <Link href="/" className="flex items-center gap-2.5 px-5 py-5 text-paper">
          <IconLogo className="size-6 text-accent-soft" />
          <span className="text-[17px] font-semibold tracking-tight">Krono</span>
        </Link>
        <nav className="flex flex-col gap-0.5 border-t border-rule px-3 py-4" aria-label="Utama">
          {NAV.map(({ key, href, label, Icon }) => (
            <Link key={key} href={href} className={navItem(key)} aria-current={active === key ? "page" : undefined}>
              <Icon />
              {label}
            </Link>
          ))}
          <span className="flex cursor-not-allowed items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm text-paper-faint/70">
            <IconMeeting />
            Rapat
            <span className="ml-auto rounded bg-ink-card px-1.5 text-[10px] text-paper-faint">segera</span>
          </span>
        </nav>
        <div className="mt-auto border-t border-rule px-3 py-4">
          <button onClick={() => void signOut()} className={`${navItem("none")} w-full`}>
            <IconLogout />
            Keluar
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile navigation */}
        <div className="flex items-center gap-1 border-b border-rule bg-ink-sunk px-4 py-2.5 md:hidden">
          <Link href="/" className="mr-3 flex items-center gap-2 font-semibold text-paper">
            <IconLogo className="size-5 text-accent-soft" />
            Krono
          </Link>
          {NAV.map(({ key, href, label }) => (
            <Link key={key} href={href} className={navItem(key)}>
              {label}
            </Link>
          ))}
          <button onClick={() => void signOut()} className={`${navItem("none")} ml-auto`}>
            Keluar
          </button>
        </div>

        <div className="sticky top-0 z-30 bg-ink/90 px-4 pb-3 pt-4 backdrop-blur md:px-8 md:pt-5">
          <button
            type="button"
            onClick={() => emit(OPEN_CAPTURE)}
            className="group flex w-full items-center gap-3 rounded-lg border border-rule-strong bg-ink-raised px-4 py-3 text-left transition-colors hover:border-accent/60"
          >
            <IconSparkle className="size-4 text-accent-soft" />
            <span className="min-w-0 flex-1 truncate text-sm text-paper-faint group-hover:text-paper-dim">
              Catat request baru... (mis. &quot;cek error upload ZFBCJ untuk Finance, urgent&quot;)
            </span>
            <span className="hidden items-center gap-1.5 sm:flex">
              <kbd className="rounded-md border-b border-rule-strong bg-ink-card px-2 py-0.5">Ctrl + K</kbd>
            </span>
          </button>
        </div>

        <div className="flex-1 px-4 pb-10 md:px-8">{children}</div>
      </div>
    </div>
  );
}
