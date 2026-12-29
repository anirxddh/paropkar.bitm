"use client";

import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { currentSemester } from "@/lib/campus";
import { useMe } from "@/lib/supabase/use-me";
import { cardBase, cardLink } from "./Shell";

export function SemesterCard({ branch, n, detail }: { branch: string; n: number; detail: string | null }) {
  const profile = useMe()?.profile;
  const yours = profile?.branch === branch && currentSemester(profile.batch_year) === n;

  const body = (
    <>
      <span className="flex min-h-[29px] items-center justify-between gap-2 text-small font-semibold text-ink-soft">
        Year {Math.ceil(n / 2)}
        {yours ? (
          <span className="rounded-full bg-marigold/15 px-3 py-1 text-marigold">You</span>
        ) : (
          detail && <ArrowUpRight size={16} aria-hidden className="transition group-hover:text-paper" />
        )}
      </span>
      <span className="grid gap-1">
        <span className="font-mono text-heading font-semibold">Sem {n}</span>
        <span className="text-small text-ink-soft">{detail ?? "Coming soon"}</span>
      </span>
    </>
  );
  const look = `${cardBase} min-h-40 ${yours ? "border-marigold" : ""}`;

  return detail ? (
    <Link href={`/learn/${branch}/${n}`} className={`${look} ${yours ? "hover:-translate-y-0.5" : cardLink}`}>
      {body}
    </Link>
  ) : (
    <div className={look}>{body}</div>
  );
}
