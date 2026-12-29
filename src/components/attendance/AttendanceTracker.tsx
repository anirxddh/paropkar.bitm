"use client";

import { ArrowRight, CalendarDays, ChevronRight, SquareCheck } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useTimetable } from "@/components/timetable/use-timetable";
import { EmptyState } from "@/components/ui/EmptyState";
import { notify } from "@/components/ui/Notice";
import { primary } from "@/components/ui/styles";
import { SignedIn, ToolLoading, ToolPage, type Profile } from "@/components/ui/Tool";
import { advice, fixFor, markKey, standing, subjects, TARGET, type Status, type Subject } from "@/lib/attendance";
import { datesFor, noClasses, type DateChange } from "@/lib/dates";
import { classesOn, clock, duration, type Class } from "@/lib/timetable";
import { useNow } from "@/lib/use-now";
import { FixCount } from "./FixCount";
import { useAttendance } from "./use-attendance";

const TITLE = "Attendance";

export function AttendanceTracker({ changes }: { changes: DateChange[] }) {
  return (
    <SignedIn
      title={TITLE}
      path="/attendance"
      icon={SquareCheck}
      heading="Know how many classes you can miss"
      text="Sign in to keep your own count. Only you can see it."
    >
      {(userId, profile) => <MyAttendance userId={userId} profile={profile} changes={changes} />}
    </SignedIn>
  );
}

function MyAttendance({ userId, profile, changes }: { userId: string; profile: Profile; changes: DateChange[] }) {
  const { mine, reload: reloadClasses } = useTimetable(userId);
  const { data, save, reload } = useAttendance(userId);
  const [fixing, setFixing] = useState<Subject | null>(null);
  const now = useNow();
  const dates = useMemo(() => datesFor(profile.campus, changes), [profile.campus, changes]);

  if (mine === null || data === null)
    return (
      <ToolPage title={TITLE}>
        <EmptyState icon={SquareCheck} title="Couldn’t load your attendance" text="Check your connection, then try again.">
          <button
            type="button"
            onClick={() => {
              reloadClasses();
              reload();
            }}
            className={primary}
          >
            Try again
          </button>
        </EmptyState>
      </ToolPage>
    );
  if (!mine || !data) return <ToolLoading title={TITLE} />;

  const { classes } = mine;
  const list = subjects(data, classes);
  if (!list.length)
    return (
      <ToolPage title={TITLE}>
        <EmptyState
          icon={CalendarDays}
          title="Add your timetable first"
          text="Then each class shows up here on its day, and marking it takes one tap."
        >
          <Link href="/timetable" className={primary}>
            Add my timetable <ArrowRight size={16} aria-hidden />
          </Link>
        </EmptyState>
      </ToolPage>
    );

  const today = classesOn(classes, dates, now.day);
  const upNext = today.find((c) => c.start > now.minutes);

  return (
    <ToolPage title={TITLE}>
      <div className="grid gap-3 lg:grid-cols-[39fr_61fr]">
        <NeedsYou subject={list[0]} />
        <section className="grid min-w-0 content-start gap-2 rounded-2xl border border-line bg-ink-2 p-5 sm:p-8">
          <h2 className="leading-[1.4] font-semibold">Were you there today?</h2>
          {!today.length && <p className="text-small text-ink-soft">{noClasses(dates, now.day) ?? "No classes today"}</p>}
          {today.map((c) => {
            const key = markKey(now.day, c);
            const wait = c.start - now.minutes;
            return (
              <ClassRow key={c.id} c={c} note={c === upNext && wait <= 60 ? `Starts in ${duration(wait)}` : c.room}>
                {wait > 0 ? (
                  <p className="text-small text-ink-soft">Not started</p>
                ) : (
                  <StatusChoice
                    label={`${c.subject}, ${clock(c.start)}`}
                    value={data.marks[key]?.[0]}
                    onChange={(status) => save({ marks: { [key]: status ? [status, c.subject] : null } })}
                  />
                )}
              </ClassRow>
            );
          })}
        </section>
      </div>

      <section aria-labelledby="all-subjects" className="grid gap-2">
        <div className="flex flex-wrap items-center justify-between gap-x-4">
          <h2 id="all-subjects" className="leading-[1.4] font-semibold">
            All subjects
          </h2>
          <p className="text-small text-ink-soft">Lowest first. The line marks {TARGET}%.</p>
        </div>
        <ul className="divide-y divide-line rounded-2xl border border-line bg-ink-2 px-5 py-1 lg:px-6 lg:py-2">
          {list.map((s) => (
            <SubjectRow key={s.name} subject={s} onOpen={() => setFixing(s)} />
          ))}
        </ul>
      </section>

      <p className="text-small text-ink-soft">Only you can see this. It’s your own count, not the college’s official record.</p>

      {fixing && (
        <FixCount
          subject={fixing}
          onSave={(count) => {
            const { name } = fixing;
            const before = data.fixes[name] ?? null;
            save({ fixes: { [name]: fixFor(name, count, data, classes) } });
            notify("Count updated", () => save({ fixes: { [name]: before } }));
            setFixing(null);
          }}
          onClose={() => setFixing(null)}
        />
      )}
    </ToolPage>
  );
}

/** The lowest subject, and what to do about it. */
function NeedsYou({ subject }: { subject: Subject }) {
  const s = standing(subject);
  const box = "grid min-w-0 content-center justify-items-start gap-3 rounded-2xl border border-line bg-ink-2 p-5 sm:p-8";
  if (!s)
    return (
      <section className={box}>
        <h2 className="leading-[1.4] font-semibold">Nothing counted yet</h2>
        <p className="text-ink-soft">Mark each class once it starts. If classes have already begun, choose a subject below to fix its count.</p>
      </section>
    );

  const classes = (n: number) => (n === 1 ? "class" : `${n} classes`);
  let text = `Don’t miss the next one, or you’ll drop below ${TARGET}%.`;
  if (s.below) text = `Attend the next ${classes(s.attend)} to reach ${TARGET}%.`;
  else if (s.miss) text = `You can miss the next ${classes(s.miss)} and stay at ${TARGET}%.`;

  return (
    <section className={box}>
      <span className={`rounded-full px-3 py-1 text-small font-semibold ${s.below ? "bg-marigold/15 text-marigold" : "bg-jade/16 text-jade"}`}>
        {s.below ? `Below ${TARGET}%` : "On track"}
      </span>
      <p className="font-mono text-big font-bold tracking-tight">{s.percent}%</p>
      <h2 className="max-w-full leading-[1.4] font-semibold break-words">{subject.name}</h2>
      <p className="text-ink-soft">{text}</p>
    </section>
  );
}

function ClassRow({ c, note, children }: { c: Class; note?: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-[68px] flex-wrap items-center justify-between gap-3 py-3">
      <div className="flex min-w-0 flex-1 basis-full items-center gap-3 sm:basis-52">
        <span className="w-20 shrink-0 font-mono text-small font-semibold text-ink-soft">{clock(c.start)}</span>
        <div className="min-w-0 flex-1">
          <p className="font-medium break-words">{c.subject}</p>
          {note && <p className="text-small break-words text-ink-soft">{note}</p>}
        </div>
      </div>
      {children}
    </div>
  );
}

const CHOICES: { status: Status; text: string; on: string }[] = [
  { status: "p", text: "Present", on: "bg-jade text-ink" },
  { status: "a", text: "Absent", on: "bg-marigold text-ink" },
  { status: "c", text: "Cancelled", on: "bg-paper/30 text-paper" },
];

/** One tap marks a class. Tapping the same answer again clears it. */
function StatusChoice({ label, value, onChange }: { label: string; value?: Status; onChange: (s: Status | null) => void }) {
  return (
    <div role="group" aria-label={label} className="flex gap-1 rounded-xl bg-ink p-1">
      {CHOICES.map(({ status, text, on }) => (
        <button
          key={status}
          type="button"
          aria-pressed={value === status}
          onClick={() => onChange(value === status ? null : status)}
          className={`min-h-11 rounded-lg px-3 py-2 text-small font-semibold transition ${value === status ? on : "text-ink-soft hover:text-paper"}`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

function SubjectRow({ subject, onOpen }: { subject: Subject; onOpen: () => void }) {
  const s = standing(subject);
  const tone = s?.below ? "text-marigold" : "";
  return (
    <li>
      {/* Phones: name and percentage, then the bar, then the advice. Desktop: all on one line. */}
      <button
        type="button"
        onClick={onOpen}
        className="grid min-h-[76px] w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-3 py-4 text-left lg:grid-cols-[minmax(0,1fr)_260px_56px_180px_18px] lg:gap-x-6"
      >
        <span className="min-w-0">
          <span className="block font-medium break-words">{subject.name}</span>
          <span className="block text-small text-ink-soft">
            {s ? `${subject.attended} of ${subject.held} ${subject.held === 1 ? "class" : "classes"}` : "No classes counted yet"}
          </span>
        </span>
        <span className={`self-start text-right font-mono text-small font-semibold lg:order-2 lg:self-center ${tone}`}>{s ? `${s.percent}%` : ""}</span>
        <span aria-hidden className="relative col-span-full block h-4 lg:order-1 lg:col-span-1">
          <span className="absolute inset-x-0 top-1 h-2 rounded-sm bg-ink" />
          <span className={`absolute top-1 left-0 h-2 rounded-sm ${s?.below ? "bg-marigold" : "bg-jade"}`} style={{ width: `${s?.percent ?? 0}%` }} />
          <span className="absolute inset-y-0 w-0.5 rounded-[1px] bg-paper" style={{ left: `${TARGET}%` }} />
        </span>
        <span className={`col-span-full text-small font-semibold lg:order-3 lg:col-span-1 lg:text-right ${tone}`}>{s ? advice(s) : "Fix the count"}</span>
        <ChevronRight size={18} aria-hidden className="text-ink-soft max-lg:hidden lg:order-4" />
      </button>
    </li>
  );
}
