"use client";

import { BookOpen, FileText, GraduationCap } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { pillButton, secondary } from "@/components/ui/styles";
import { EXAMS, campusLabel, type Exam, type Kind, type Resource } from "@/lib/resources";
import { createClient } from "@/lib/supabase/client";
import { useMe } from "@/lib/supabase/use-me";
import { FileRow } from "./FileRow";
import { UploadButton } from "./UploadDialog";

const WORDS = {
  notes: { one: "note", many: "notes", icon: BookOpen },
  guide: { one: "guide", many: "guides", icon: GraduationCap },
  pyq: { one: "question paper", many: "question papers", icon: FileText },
} as const;

export function Resources({
  items,
  hasPapers,
  code,
  title,
  kind,
  base,
}: {
  items: Resource[];
  hasPapers: boolean;
  code: string;
  title: string;
  kind: Kind;
  base: string;
}) {
  const me = useMe();
  const [filter, setFilter] = useState("all");
  const [votes, setVotes] = useState<Set<string>>(new Set());
  const [own, setOwn] = useState<Set<string>>(new Set());
  const [counts, setCounts] = useState<Record<string, number>>({});
  const userId = me?.id;

  // Which of these has the student upvoted, and which are theirs?
  useEffect(() => {
    if (!userId || !items.length) return;
    const supabase = createClient();
    const ids = items.map((r) => r.id);
    supabase
      .from("resource_votes")
      .select("resource_id")
      .eq("user_id", userId)
      .in("resource_id", ids)
      .then(({ data }) => setVotes(new Set((data ?? []).map((v) => v.resource_id as string))));
    supabase
      .from("resources")
      .select("id")
      .eq("uploader", userId)
      .in("id", ids)
      .then(({ data }) => setOwn(new Set((data ?? []).map((r) => r.id as string))));
  }, [userId, items]);

  // Papers are the same exam everywhere. Notes and guides stay on one campus;
  // a visitor who isn't signed in has no campus, so they see all of them.
  const shared = kind === "pyq";
  const campus = shared ? undefined : me?.profile?.campus;
  const mine = useMemo(() => (campus ? items.filter((r) => r.campus === campus) : items), [items, campus]);
  const professors = useMemo(
    () => [...new Set(items.filter((r) => !campus || r.campus === campus).flatMap((r) => r.professor ?? []))].sort(),
    [items, campus],
  );

  if (!shared && (me === undefined || (me && me.profile === undefined))) return <Waiting />;

  const w = WORDS[kind];
  const from = shared ? "" : campus ? ` from BIT ${campusLabel(campus)}` : ", all campuses";
  const upload = <UploadButton code={code} subject={title} kind={kind} professors={professors} />;

  if (!mine.length)
    return (
      <div className="grid justify-items-center gap-5 rounded-2xl border border-dashed border-paper/30 px-5 py-10 text-center sm:py-14">
        <span className="grid size-12 place-items-center rounded-xl bg-ink-2 text-marigold">
          <w.icon size={22} aria-hidden />
        </span>
        <div>
          <p className="leading-[1.4] font-semibold">
            No {w.many}
            {campus ? from : ""} yet
          </p>
          <p className="mx-auto mt-2 max-w-[52ch] text-small text-ink-soft">
            Yours would be the first.
            {!shared && hasPapers && " Question papers for this subject are already here, from all five campuses."}
          </p>
        </div>
        <div className="flex w-full flex-col justify-center gap-2 sm:flex-row">
          {upload}
          {!shared && hasPapers && (
            <Link href={`${base}/pyqs`} className={secondary}>
              See question papers
            </Link>
          )}
        </div>
      </div>
    );

  const exams = (Object.keys(EXAMS) as Exam[]).filter((e) => mine.some((r) => r.exam === e));
  const filters = shared ? exams.map((id) => ({ id, label: EXAMS[id] })) : professors.map((p) => ({ id: p, label: p }));
  const current = filters.some((f) => f.id === filter) ? filter : "all";
  const shown = current === "all" ? mine : mine.filter((r) => (shared ? r.exam : r.professor) === current);

  const years = [...new Set(shown.map((r) => r.year))].sort((a, b) => (b ?? 0) - (a ?? 0));
  const groups = shared ? years.map((y) => ({ y, rows: shown.filter((r) => r.year === y) })) : [{ y: null, rows: shown }];

  return (
    <section aria-label={w.many} className="grid gap-6 sm:gap-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="leading-[1.4] font-semibold">
            {mine.length} {mine.length === 1 ? w.one : w.many}
            {from}
          </h2>
          <p className="mt-1 text-small text-ink-soft">
            {shared
              ? "Shared by all five campuses, because everyone sits the same exam."
              : campus
                ? `${kind === "notes" ? "Notes" : "Guides"} stay on your campus, because every professor teaches it differently.`
                : "Sign in to see only your own campus."}
          </p>
        </div>
        {upload}
      </div>

      {filters.length > 1 && (
        <div role="group" aria-label={shared ? "Exam" : "Professor"} className="flex flex-wrap gap-2">
          {[{ id: "all", label: "All" }, ...filters].map((f) => (
            <button key={f.id} type="button" aria-pressed={current === f.id} onClick={() => setFilter(f.id)} className={pillButton}>
              {f.label}
            </button>
          ))}
        </div>
      )}

      {groups.map(({ y, rows }) => (
        <div key={y ?? "all"} className="grid gap-3">
          {shared && <h3 className="leading-[1.4] font-semibold">{y ?? "Year not known"}</h3>}
          <ul className="grid gap-3">
            {rows.map((r) => (
              <FileRow
                key={r.id}
                r={r}
                code={code}
                showCampus={!shared && !campus}
                signedIn={me === undefined ? undefined : Boolean(me)}
                own={own.has(r.id)}
                voted={votes.has(r.id)}
                count={counts[r.id] ?? r.upvotes}
                onVoted={(on, count) => {
                  setVotes((v) => {
                    const next = new Set(v);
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
      ))}
    </section>
  );
}

function Waiting() {
  return (
    <div aria-hidden className="grid animate-pulse gap-3">
      <div className="mb-4 h-11 w-64 rounded-lg bg-ink-2" />
      <div className="h-[90px] rounded-2xl border border-line bg-ink-2" />
    </div>
  );
}
