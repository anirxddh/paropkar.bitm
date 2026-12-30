"use client";

import { ArrowRight, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { useMe, type Me } from "@/lib/supabase/use-me";
import { EmptyState } from "./EmptyState";
import { primary } from "./styles";

// The frame shared by tools that only make sense signed in: Timetable,
// Attendance and Library.

export type Profile = NonNullable<Me["profile"]>;

export function ToolPage({ title, actions, children }: { title: ReactNode; actions?: ReactNode; children: ReactNode }) {
  return (
    <div className="grid gap-6 sm:gap-8">
      <header className="flex min-h-11 items-center justify-between gap-4">
        <h1 className="font-mono text-heading font-semibold">{title}</h1>
        {actions}
      </header>
      {children}
    </div>
  );
}

export function ToolLoading({ title }: { title: ReactNode }) {
  return (
    <ToolPage title={title}>
      <div aria-busy className="h-60 animate-pulse rounded-2xl border border-line bg-ink-2" />
    </ToolPage>
  );
}

/** Shows the tool to signed-in students. Everyone else sees what it's for, and how to sign in. */
export function SignedIn({
  title,
  path,
  icon,
  tone,
  heading,
  text,
  children,
}: {
  title: ReactNode;
  /** The tool's address, to come back to after signing in. */
  path: string;
  icon: LucideIcon;
  tone?: "jade" | "marigold";
  heading: string;
  text: string;
  children: (userId: string, profile: Profile) => ReactNode;
}) {
  const me = useMe();
  if (me?.profile) return children(me.id, me.profile);
  if (me === undefined || (me && me.profile === undefined)) return <ToolLoading title={title} />;
  return (
    <ToolPage title={title}>
      <EmptyState icon={icon} tone={tone} title={heading} text={text}>
        <Link href={`${me ? "/welcome" : "/signin"}?next=${encodeURIComponent(path)}`} className={`${primary} max-sm:w-full max-sm:px-2`}>
          {me ? "Finish signing up" : "Sign in with your college email"} <ArrowRight size={16} aria-hidden />
        </Link>
      </EmptyState>
    </ToolPage>
  );
}
