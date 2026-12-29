"use client";

import { CalendarDays, Flag } from "lucide-react";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { REPO_URL } from "@/components/landing/data";
import { pillButton, secondary } from "@/components/ui/styles";
import {
  countdown,
  datesFor,
  describe,
  filterDates,
  monthName,
  todayInIndia,
  weekday,
  weeksOf,
  whereWeAre,
  type DateChange,
  type Filter,
  type TimelineDate,
  type Weeks,
} from "@/lib/dates";
import { createClient } from "@/lib/supabase/client";
import { useMe } from "@/lib/supabase/use-me";
import { UpdateDates } from "./UpdateDates";

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "Everything" },
  { id: "exams", label: "Exams" },
  { id: "holidays", label: "Holidays" },
];

/** The page is prepared ahead of time, so the browser corrects the day. */
function useToday(builtOn: string) {
  return useSyncExternalStore(
    (changed) => {
      document.addEventListener("visibilitychange", changed);
      return () => document.removeEventListener("visibilitychange", changed);
    },
    todayInIndia,
    () => builtOn,
  );
}

export function Timeline({ changes, builtOn }: { changes: DateChange[]; builtOn: string }) {
  const me = useMe();
  const today = useToday(builtOn);
  const [filter, setFilter] = useState<Filter>("all");
  const names = useNames(me?.id, changes);

  const campus = me?.profile?.campus;
  const dates = useMemo(() => datesFor(campus, changes), [campus, changes]);
  const answer = countdown(dates, today);
  const weeks = weeksOf(dates, today);
  const shown = filterDates(dates, filter);

  // Today sits between what has started and what's still to come.
  type Row = { day: string; date: TimelineDate | null };
  const rows: Row[] = shown.map((date) => ({ day: date.from, date }));
  if (filter === "all") {
    const at = rows.findIndex((r) => r.day >= today);
    rows.splice(at < 0 ? rows.length : at, 0, { day: today, date: null });
  }
  const months: { key: string; rows: Row[] }[] = [];
  for (const row of rows) {
    const key = row.day.slice(0, 7);
    if (months.at(-1)?.key !== key) months.push({ key, rows: [] });
    months.at(-1)!.rows.push(row);
  }

  const addToCalendar = (className: string) => (
    <a href={`/semester/calendar.ics${campus ? `?campus=${campus}` : ""}`} className={`${secondary} ${className}`}>
      Add to my calendar <CalendarDays size={16} aria-hidden />
    </a>
  );

  return (
    <div className="grid gap-6 sm:gap-8">
      <header className="flex min-h-11 items-center justify-between gap-4">
        <h1 className="font-mono text-heading font-semibold">Semester Timeline</h1>
        {addToCalendar("max-sm:hidden")}
      </header>

      <section aria-label="What’s next" className="grid gap-6 rounded-2xl border border-line bg-ink-2 p-5 sm:p-8">
        <div className="grid gap-2">
          <p className="font-mono text-big font-bold tracking-tight">{answer.head}</p>
          <p className="text-ink-soft">{answer.text}</p>
        </div>
        {weeks && <WeekBar weeks={weeks} over={weeks.current === null && whereWeAre(dates, today) === "Classes are over"} />}
      </section>

      <div role="group" aria-label="Show" className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)} className={pillButton}>
            {f.label}
          </button>
        ))}
      </div>

      {months.map((m) => (
        <section key={m.key} aria-labelledby={`month-${m.key}`} className="grid gap-2 sm:grid-cols-[160px_minmax(0,1fr)] sm:gap-8">
          <h2 id={`month-${m.key}`} className="leading-[1.4] font-semibold sm:pt-6">
            {monthName(`${m.key}-01`)}
          </h2>
          <ul>
            {m.rows.map(({ day, date }, i) =>
              date ? (
                <DateRow
                  key={`${date.title}-${date.from}`}
                  d={date}
                  over={date.to < today}
                  // No line next to the Today box, which has its own border.
                  line={i > 0 && m.rows[i - 1].date !== null}
                  by={date.change && names[date.change.id]}
                />
              ) : (
                <li key="today" aria-current="date" className={`${row} rounded-xl border border-jade`}>
                  <span className={`${when} text-jade max-sm:pl-2`}>{weekday(day)}</span>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">Today</p>
                    <p className="text-small text-ink-soft">{whereWeAre(dates, today)}</p>
                  </div>
                </li>
              ),
            )}
          </ul>
        </section>
      ))}

      {addToCalendar("w-full sm:hidden")}

      <div className="grid justify-items-start gap-2">
        <p className="text-small text-ink-soft">
          From the college’s academic calendar and holiday list. One list for all five campuses. If the college changes a date, anyone can
          update it here.
        </p>
        <UpdateDates dates={dates} />
      </div>

      <a
        href={`${REPO_URL}/issues/new?title=Wrong+date+on+the+Semester+Timeline`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-11 items-center gap-2 justify-self-start text-small font-semibold hover:text-marigold"
      >
        <Flag size={16} aria-hidden className="text-ink-soft" /> Report a wrong date
      </a>
    </div>
  );
}

const row = "flex min-h-[68px] items-center gap-3 py-3 sm:min-h-[77px] sm:gap-6 sm:px-4";
const when = "w-16 shrink-0 font-mono text-small font-semibold sm:w-24";

function DateRow({ d, over, line, by }: { d: TimelineDate; over: boolean; line: boolean; by?: string }) {
  return (
    <li className={`${row} ${line ? "border-t border-line" : ""} ${over ? "text-ink-soft" : ""}`}>
      <time dateTime={d.from} className={when}>
        {weekday(d.from)}
      </time>
      <div className="min-w-0 flex-1">
        <p className="font-medium break-words">{over ? (d.past ?? d.title) : d.title}</p>
        <p className="text-small text-ink-soft">{describe(d)}</p>
        {d.change && (
          <p className="mt-1 flex flex-wrap items-center gap-x-3 text-small text-ink-soft">
            {d.change.status === "new" && <Tag>Not checked yet</Tag>}
            {by && <span>Changed by {by}</span>}
            <a
              href={d.change.notice_url}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-paper"
            >
              See the notice
            </a>
          </p>
        )}
      </div>
      {d.kind === "exam" && <Tag>Exam</Tag>}
    </li>
  );
}

function Tag({ children }: { children: string }) {
  return <span className="shrink-0 rounded-full bg-marigold/15 px-3 py-1 text-small font-semibold text-marigold">{children}</span>;
}

const WEEK = { now: "bg-jade text-ink", mid: "bg-marigold text-ink", done: "bg-paper/30", next: "border border-line bg-ink" } as const;

function WeekBar({ weeks: { total, current, midSems }, over }: { weeks: Weeks; over: boolean }) {
  const look = (n: number): keyof typeof WEEK => {
    if (n === current) return "now";
    if (over || (current && n < current)) return "done";
    return midSems.includes(n) ? "mid" : "next";
  };
  const label = [
    current ? `Week ${current} of ${total}.` : `${total} weeks of classes.`,
    midSems.length > 0 && `Mid-sems fall in week ${midSems.join(" and ")}.`,
  ];

  return (
    <div className="grid gap-3">
      <div role="img" aria-label={label.filter(Boolean).join(" ")} className="flex gap-[3px] sm:gap-1.5">
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            className={`grid h-7 min-w-0 flex-1 place-items-center rounded-md font-mono text-small font-semibold sm:h-9 ${WEEK[look(i + 1)]}`}
          >
            <span className="max-sm:hidden">{i + 1}</span>
          </span>
        ))}
      </div>
      <div aria-hidden className="flex flex-wrap gap-x-5 gap-y-2 text-small text-ink-soft">
        {(
          [
            ["now", "This week"],
            ["mid", "Mid-sems"],
            ["done", "Done"],
          ] as const
        ).map(([id, text]) => (
          <span key={id} className="flex items-center gap-2">
            <span className={`size-3 rounded-[3px] ${WEEK[id]}`} /> {text}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Who made each change. Names are only for signed-in students. */
function useNames(userId: string | undefined, changes: DateChange[]) {
  const [names, setNames] = useState<Record<string, string>>({});
  const any = changes.length > 0;
  useEffect(() => {
    if (!userId || !any) return;
    let live = true;
    createClient()
      .from("date_changes")
      .select("id, profiles(name)")
      .then(({ data }) => {
        const rows = (data ?? []) as unknown as { id: string; profiles: { name: string } | null }[];
        if (live) setNames(Object.fromEntries(rows.flatMap((r) => (r.profiles ? [[r.id, r.profiles.name]] : []))));
      });
    return () => {
      live = false;
    };
  }, [userId, any, changes]);
  return userId ? names : {};
}
