"use client";

import { ArrowBigUp, Flag, Trash2 } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useTransition } from "react";
import { report, setVote } from "@/app/learn/actions";
import { notify } from "@/components/ui/Notice";
import { ChoiceRow, Sheet } from "@/components/ui/Sheet";
import { primary } from "@/components/ui/styles";
import { REPORT_REASONS, campusLabel, fileUrl, formatBytes, type ReportReason, type Resource } from "@/lib/resources";
import { DeleteUpload } from "./DeleteUpload";

/** One shared PDF. The whole row opens it, the arrow upvotes, the flag reports.
 *  On your own files the flag is a bin instead. */
export function FileRow({
  r,
  code,
  showCampus,
  signedIn,
  own,
  voted,
  count,
  onVoted,
}: {
  r: Resource;
  code: string;
  showCampus: boolean;
  signedIn: boolean | undefined;
  own: boolean;
  voted: boolean;
  count: number;
  onVoted: (on: boolean, count: number) => void;
}) {
  const pathname = usePathname();
  const [pending, start] = useTransition();
  const [reported, setReported] = useState(false);
  const [sheet, setSheet] = useState<"report" | "delete" | null>(null);

  const meta = [
    showCampus ? campusLabel(r.campus) : null,
    r.professor,
    r.kind === "pyq" ? null : r.year,
    r.pages ? `${r.pages} ${r.pages === 1 ? "page" : "pages"}` : null,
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
        notify(res.error);
      }
    });
  }

  const voteLook = `relative z-10 flex h-14 w-12 shrink-0 flex-col items-center justify-center rounded-xl border font-mono text-small font-semibold transition disabled:opacity-60 ${
    voted ? "border-marigold bg-marigold/15 text-marigold" : "border-line text-ink-soft hover:border-paper/30 hover:text-paper"
  }`;
  const iconButton = "relative z-10 grid size-11 shrink-0 place-items-center rounded-lg text-ink-soft hover:bg-ink hover:text-paper";

  return (
    <li className="relative flex items-center gap-4 rounded-2xl border border-line bg-ink-2 py-4 pr-5 pl-4 transition hover:border-paper/30">
      {signedIn === false ? (
        <Link href={`/signin?next=${encodeURIComponent(pathname)}`} aria-label={`Sign in to upvote. ${count} upvotes`} className={voteLook}>
          <ArrowBigUp size={20} aria-hidden />
          {count}
        </Link>
      ) : (
        <button
          type="button"
          onClick={vote}
          disabled={signedIn === undefined || pending}
          aria-pressed={voted}
          aria-label={`Upvote. ${count} upvotes`}
          className={voteLook}
        >
          <ArrowBigUp size={20} aria-hidden className={voted ? "fill-current" : ""} />
          {count}
        </button>
      )}

      <div className="min-w-0 flex-1">
        <a
          href={fileUrl(r.id)}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="block font-medium break-words after:absolute after:inset-0 after:rounded-2xl"
        >
          {r.title}
          <span className="sr-only"> (opens PDF in a new tab)</span>
        </a>
        <p className="mt-1 text-small text-ink-soft">{meta.join(" · ")}</p>
      </div>

      {own ? (
        <button type="button" aria-label={`Delete ${r.title}`} title="Delete" onClick={() => setSheet("delete")} className={iconButton}>
          <Trash2 size={16} aria-hidden />
        </button>
      ) : (
        signedIn &&
        !reported && (
          <button type="button" aria-label={`Report ${r.title}`} title="Report" onClick={() => setSheet("report")} className={iconButton}>
            <Flag size={16} aria-hidden />
          </button>
        )
      )}

      {sheet === "delete" && <DeleteUpload id={r.id} title={r.title} onClose={() => setSheet(null)} />}
      {sheet === "report" && (
        <ReportSheet r={r} code={code} onClose={() => setSheet(null)} onSent={() => setReported(true)} />
      )}
    </li>
  );
}

function ReportSheet({ r, code, onClose, onSent }: { r: Resource; code: string; onClose: () => void; onSent: () => void }) {
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function send() {
    if (!reason) return;
    start(async () => {
      const res = await report(r.id, code, reason);
      if (!res.ok) return setError(res.error);
      notify("Report sent. Thank you!");
      onSent();
      onClose();
    });
  }

  return (
    <Sheet title="What’s wrong with it?" sub={r.title} onClose={onClose}>
      <fieldset className="grid gap-2">
        <legend className="sr-only">Reason</legend>
        {(Object.entries(REPORT_REASONS) as [ReportReason, string][]).map(([id, text]) => (
          <ChoiceRow key={id} name="reason" value={id} checked={reason === id} onChange={() => setReason(id)} title={text} />
        ))}
      </fieldset>
      {error && (
        <p role="alert" className="text-small text-marigold">
          {error}
        </p>
      )}
      <div className="grid gap-3">
        <button type="button" onClick={send} disabled={!reason || pending} className={primary}>
          {pending ? "Sending…" : "Send report"}
        </button>
        <p className="text-center text-small text-ink-soft">Three reports hide a file until a maintainer checks it.</p>
      </div>
    </Sheet>
  );
}
