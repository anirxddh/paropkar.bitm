"use client";

import { ArrowRight, FileUp, LogOut, MapPin, User } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { GithubMark } from "@/components/landing/GithubMark";
import { REPO_URL } from "@/components/landing/data";
import { primary } from "@/components/ui/styles";
import { campusLabel } from "@/lib/resources";
import { useMe, type Me } from "@/lib/supabase/use-me";
import { AllTools } from "./AllTools";

export function NavActions() {
  const me = useMe();
  const pathname = usePathname();

  return (
    <div className="flex items-center gap-2">
      {me?.profile && (
        <Link
          href="/profile"
          aria-label={`Your campus: ${campusLabel(me.profile.campus)}`}
          className="hidden min-h-11 items-center gap-2 rounded-lg px-3 text-small font-semibold hover:bg-ink-2 sm:flex"
        >
          <MapPin size={16} aria-hidden className="text-jade" />
          {campusLabel(me.profile.campus)}
        </Link>
      )}
      <AllTools branch={me?.profile?.branch} />
      <a
        href={REPO_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Paropkar on GitHub"
        title="GitHub"
        className="hidden size-11 place-items-center rounded-lg text-ink-soft transition-colors hover:bg-ink-2 hover:text-paper sm:grid"
      >
        <GithubMark size={20} />
      </a>
      {me ? (
        <AccountMenu me={me} />
      ) : (
        pathname !== "/signin" && (
          // Holds its place, unseen, until we know whether someone is signed in.
          <Link href="/signin" className={`${primary} whitespace-nowrap max-sm:px-4 ${me === undefined ? "invisible" : ""}`}>
            Sign in <ArrowRight size={16} aria-hidden />
          </Link>
        )
      )}
    </div>
  );
}

const item =
  "flex min-h-12 w-full items-center gap-3 rounded-lg p-3 text-left text-small font-semibold hover:bg-ink focus-visible:-outline-offset-2";

function AccountMenu({ me }: { me: Me }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const escape = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  const row = (href: string, icon: ReactNode, label: string, value?: ReactNode, className = "") => (
    <Link href={href} onClick={() => setOpen(false)} className={`${item} ${className}`}>
      <span className="text-ink-soft">{icon}</span>
      <span className="flex-1">{label}</span>
      {value !== undefined && <span className="font-normal text-ink-soft">{value}</span>}
    </Link>
  );

  return (
    <div ref={box} className="sm:relative">
      <button
        ref={button}
        type="button"
        aria-label="Your account"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="grid size-11 place-items-center rounded-full"
      >
        <span className="grid size-10 place-items-center rounded-full bg-marigold font-mono text-small font-semibold text-ink">
          {(me.name.trim()[0] ?? "?").toUpperCase()}
        </span>
      </button>
      {open && (
        <div className="absolute inset-x-5 top-full mt-1 rounded-2xl border border-paper/30 bg-ink-2 p-2 shadow-[0_16px_40px_rgb(0_0_0/0.45)] sm:inset-x-auto sm:right-0 sm:w-80">
          <div className="p-3">
            <p className="truncate font-medium">{me.name}</p>
            <p className="truncate text-small text-ink-soft">{me.email}</p>
          </div>
          {me.profile &&
            row("/profile", <MapPin size={18} aria-hidden />, "Campus", campusLabel(me.profile.campus), "sm:hidden")}
          {row("/profile", <User size={18} aria-hidden />, "Profile")}
          {row("/profile#uploads", <FileUp size={18} aria-hidden />, "My uploads", me.uploads)}
          <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className={`${item} sm:hidden`}>
            <span className="text-ink-soft">
              <GithubMark size={18} />
            </span>
            GitHub
          </a>
          <form action="/auth/signout" method="post">
            <button type="submit" className={item}>
              <LogOut size={18} aria-hidden className="text-ink-soft" /> Sign out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
