"use client";

import { ArrowBigUp, ExternalLink, Flag } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { report, setVote } from "@/app/learn/actions";
import {
  CAMPUSES,
  EXAMS,
  KINDS,
  REPORT_REASONS,
  campusLabel,
  fileUrl,
  formatBytes,
  type ReportReason,
  type Resource,
} from "@/lib/resources";
import { createClient } from "@/lib/supabase/client";
import { useUserId } from "@/lib/supabase/use-user";

const dateFmt = new Intl.DateTimeFormat("en-IN", { month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

export function ResourceItems({ items, code }: { items: Resource[]; code: string }) {
  const userId = useUserId();
  const [campus, setCampus] = useState<string>("all");
  const [mine, setMine] = useState<Set<string>>(new Set());
  const [counts, setCounts] = useState<Record<string, number>>({});

  // Which of these has the signed-in student already upvoted?
  useEffect(() => {
    if (!userId) return;
    createClient()
      .from("resource_votes")
      .select("resource_id")
      .eq("user_id", userId)
      .in(
        "resource_id",
        items.map((r) => r.id),
      )
      .then(({ data }) => setMine(new Set((data ?? []).map((v) => v.resource_id as string))));
  }, [userId, items]);

  const campuses = useMemo(() => new Set(items.map((r) => r.campus)), [items]);
  const shown = campus === "all" ? items : items.filter((r) => r.campus === campus);

  return (
    <div className="grid gap-4">
      {campuses.size > 1 && (
        <div role="group" aria-label="Filter by campus" className="flex flex-wrap gap-2">
          {[{ id: "all", label: "All campuses" }, ...CAMPUSES.filter((c) => campuses.has(c.id))].map((c) => (
            <button
              key={c.id}
              type="button"
              aria-pressed={campus === c.id}
              onClick={() => setCampus(c.id)}
              className="rounded-lg border border-line px-3.5 py-1.5 text-small transition hover:border-paper/30 aria-pressed:border-marigold aria-pressed:bg-marigold aria-pressed:text-ink"
            >
              {c.label}
            </button>
          ))}
        </div>
      )}

      <ul className="grid gap-3">
        {shown.map((r) => (
          <Item
            key={r.id}
            r={r}
            code={code}
            signedIn={userId === undefined ? undefined : Boolean(userId)}
            voted={mine.has(r.id)}
            count={counts[r.id] ?? r.upvotes}
            onVoted={(on, count) => {
              setMine((m) => {
                const next = new Set(m);
                if (on) next.add(r.id);
                else next.delete(r.id);
                return next;
              });
              setCounts((c) => ({ ...c, [r.id]: count }));
            }}
          />
        ))}
      </ul>
    </div>
  );
}

function Item({
  r,
  code,
  signedIn,
  voted,
  count,
  onVoted,
}: {
  r: Resource;
  code: string;
  signedIn: boolean | undefined;
  voted: boolean;
  count: number;
  onVoted: (on: boolean, count: number) => void;
}) {
  const pathname = usePathname();
  const [pending, start] = useTransition();
  const [note, setNote] = useState<string | null>(null);
  const [reported, setReported] = useState(false);

  const meta = [
    r.kind === "pyq" && r.exam ? EXAMS[r.exam] : r.kind === "guide" ? KINDS.guide : null,
    r.year,
    campusLabel(r.campus),
    r.pages ? `${r.pages} pages` : null,
    formatBytes(r.size_bytes),
  ].filter(Boolean);

  function vote() {
    const on = !voted;
    const before = count;
    onVoted(on, Math.max(0, count + (on ? 1 : -1)));
    start(async () => {
      const res = await setVote(r.id, code, on);
      if (!res.ok) {
        onVoted(!on, before);
        setNote(res.error);
      }
    });
  }

  function sendReport(reason: ReportReason) {
    start(async () => {
      const res = await report(r.id, code, reason);
      if (res.ok) setReported(true);
      setNote(res.ok ? "Reported. Thanks for keeping this tidy." : res.error);
    });
  }

  const signInHref = `/signin?next=${encodeURIComponent(pathname)}`;

  return (
    <li className="flex gap-3 rounded-2xl border border-line bg-ink-2 p-4 sm:gap-4 sm:p-5">
      {signedIn === false ? (
        <Link href={signInHref} aria-label={`Sign in to upvote. ${count} upvotes`} className={voteBox(false)}>
          <ArrowBigUp size={20} aria-hidden />
          <span className="font-mono text-small">{count}</span>
        </Link>
      ) : (
        <button
          type="button"
          onClick={vote}
          disabled={signedIn === undefined || pending}
          aria-pressed={voted}
          aria-label={`${voted ? "Remove upvote" : "Upvote"}. ${count} upvotes`}
          className={voteBox(voted)}
        >
          <ArrowBigUp size={20} aria-hidden className={voted ? "fill-current" : ""} />
          <span className="font-mono text-small">{count}</span>
        </button>
      )}

      <div className="min-w-0 flex-1">
        <a
          href={fileUrl(r.id)}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="group inline-flex max-w-full items-start gap-2 font-semibold break-words hover:text-marigold"
        >
          <span className="min-w-0">{r.title}</span>
          <ExternalLink size={15} aria-hidden className="mt-1 shrink-0 opacity-60 group-hover:opacity-100" />
          <span className="sr-only">(opens PDF in a new tab)</span>
        </a>
        <p className="mt-1.5 flex flex-wrap gap-x-2 text-small text-ink-soft">
          {meta.map((m, i) => (
            <span key={i}>
              {i > 0 && <span aria-hidden className="mr-2 opacity-50">·</span>}
              {m}
            </span>
          ))}
        </p>
        <p className="mt-1 text-small text-ink-soft/70">Shared {dateFmt.format(new Date(r.created_at))}</p>
        {note && (
          <p role="status" className="mt-2 text-small text-marigold">
            {note}
          </p>
        )}
      </div>

      {signedIn && !reported && (
        <details className="relative self-start">
          <summary
            aria-label="Report this file"
            className="grid size-9 cursor-pointer list-none place-items-center rounded-lg text-ink-soft hover:bg-ink hover:text-paper [&::-webkit-details-marker]:hidden"
          >
            <Flag size={16} aria-hidden />
          </summary>
          <div className="absolute right-0 z-20 mt-2 w-60 rounded-xl border border-line bg-ink p-2 shadow-xl">
            <p className="px-3 py-2 text-small text-ink-soft">What&apos;s wrong with it?</p>
            {Object.entries(REPORT_REASONS).map(([id, label]) => (
              <button
                key={id}
                type="button"
                disabled={pending}
                onClick={(e) => {
                  (e.currentTarget.closest("details") as HTMLDetailsElement).open = false;
                  sendReport(id as ReportReason);
                }}
                className="block w-full rounded-lg px-3 py-2 text-left text-small hover:bg-ink-2"
              >
                {label}
              </button>
            ))}
          </div>
        </details>
      )}
    </li>
  );
}

function voteBox(active: boolean) {
  return `flex h-14 w-12 shrink-0 flex-col items-center justify-center rounded-xl border transition disabled:opacity-60 ${
    active ? "border-marigold bg-marigold/15 text-marigold" : "border-line text-ink-soft hover:border-paper/30 hover:text-paper"
  }`;
}
