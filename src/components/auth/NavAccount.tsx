"use client";

import { ArrowRight, LogOut } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Who = { name: string; email: string } | null;

// Runs in the browser so every page can stay static: the nav first renders
// "Sign in", then swaps to the account button if a session cookie exists.
export function NavAccount() {
  const [who, setWho] = useState<Who>(null);

  useEffect(() => {
    const supabase = createClient();
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      const u = session?.user;
      const meta = (u?.user_metadata ?? {}) as { full_name?: string; name?: string };
      setWho(u ? { name: meta.full_name ?? meta.name ?? u.email ?? "", email: u.email ?? "" } : null);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  if (!who) {
    return (
      <Link
        href="/signin"
        className="inline-flex items-center gap-2 rounded-lg bg-marigold px-4 py-2.5 font-mono text-small font-semibold whitespace-nowrap text-ink transition hover:-translate-y-px hover:bg-marigold-hover"
      >
        Sign in <ArrowRight size={15} aria-hidden />
      </Link>
    );
  }

  const initial = (who.name.trim()[0] ?? "?").toUpperCase();
  return (
    <details className="relative">
      <summary
        aria-label="Your account"
        className="grid size-10 cursor-pointer list-none place-items-center rounded-full bg-marigold font-mono font-bold text-ink [&::-webkit-details-marker]:hidden"
      >
        {initial}
      </summary>
      <div className="absolute right-0 mt-2 w-64 rounded-xl border border-line bg-ink-2 p-2 shadow-xl">
        <div className="px-3 py-2">
          <p className="truncate font-semibold">{who.name}</p>
          <p className="truncate text-small text-ink-soft">{who.email}</p>
        </div>
        <form action="/auth/signout" method="post">
          <button
            type="submit"
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-small text-ink-soft transition hover:bg-ink hover:text-paper"
          >
            <LogOut size={15} aria-hidden /> Sign out
          </button>
        </form>
      </div>
    </details>
  );
}
