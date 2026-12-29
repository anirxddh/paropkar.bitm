"use client";

import { ArrowRight, CalendarDays, Check, ExternalLink, Plus } from "lucide-react";
import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import { notify } from "@/components/ui/Notice";
import { primary, secondary } from "@/components/ui/styles";
import { branchLabel } from "@/lib/campus";
import { datesFor, type DateChange } from "@/lib/dates";
import { campusLabel } from "@/lib/resources";
import { useMe, type Me } from "@/lib/supabase/use-me";
import {
  clash,
  classesIn,
  clock,
  DAYS,
  MAX_CLASSES,
  moveClass,
  newId,
  nextCard,
  nowInIndia,
  removeClass,
  semesterOf,
  subjectsFor,
  weekToShow,
  type Class,
  type Slotted,
} from "@/lib/timetable";
import { ClassForm, type ClassInput } from "./ClassForm";
import { DayView } from "./DayView";
import { useTimetable, type Offer } from "./use-timetable";
import { WeekGrid } from "./WeekGrid";

type Profile = NonNullable<Me["profile"]>;

export function Timetable({ changes }: { changes: DateChange[] }) {
  const me = useMe();
  if (me?.profile) return <MyTimetable userId={me.id} profile={me.profile} changes={changes} />;
  if (me === undefined || (me && me.profile === undefined)) return <Loading />;

  return (
    <Page>
      <EmptyState
        icon={CalendarDays}
        title="Build your week once"
        text="Sign in to keep your own timetable. Holidays and mid-sems are already left out."
      >
        <Link href={`${me ? "/welcome" : "/signin"}?next=%2Ftimetable`} className={`${primary} max-sm:w-full max-sm:px-2`}>
          {me ? "Finish signing up" : "Sign in with your college email"} <ArrowRight size={16} aria-hidden />
        </Link>
      </EmptyState>
    </Page>
  );
}

function Page({ actions, children }: { actions?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="grid gap-6 sm:gap-8">
      <header className="flex min-h-11 items-center justify-between gap-4">
        <h1 className="font-mono text-heading font-semibold">Timetable</h1>
        {actions}
      </header>
      {children}
    </div>
  );
}

function Loading() {
  return (
    <Page>
      <div aria-busy className="h-60 animate-pulse rounded-2xl border border-line bg-ink-2" />
    </Page>
  );
}

/** The current minute, so countdowns keep up. 0 before the page wakes up. */
function useMinute() {
  return useSyncExternalStore(
    (changed) => {
      const t = setInterval(changed, 5000);
      document.addEventListener("visibilitychange", changed);
      return () => {
        clearInterval(t);
        document.removeEventListener("visibilitychange", changed);
      };
    },
    () => Math.floor(Date.now() / 60_000),
    () => 0,
  );
}

export function MyTimetable({ userId, profile, changes }: { userId: string; profile: Profile; changes: DateChange[] }) {
  const { mine, offer, save, reload } = useTimetable(userId);
  const [ownInstead, setOwnInstead] = useState(false);
  /** The open form: a new class (maybe with a slot picked), or one being changed. */
  const [form, setForm] = useState<{ slot?: Slotted; editing?: Class } | null>(null);

  const now = nowInIndia(useMinute() * 60_000);
  const dates = useMemo(() => datesFor(profile.campus, changes), [profile.campus, changes]);

  if (mine === undefined) return <Loading />;
  if (mine === null)
    return (
      <Page>
        <EmptyState icon={CalendarDays} title="Couldn’t load your timetable" text="Check your connection, then try again.">
          <button type="button" onClick={reload} className={primary}>
            Try again
          </button>
        </EmptyState>
      </Page>
    );

  const { classes, shared } = mine;
  const week = weekToShow(dates, now.day);
  const shown = classesIn(classes, week);
  const className = `${branchLabel(profile.branch)}, Semester ${semesterOf(profile.batch_year)}, BIT ${campusLabel(profile.campus)}`;
  const subjects = [...new Set([...subjectsFor(profile.branch, profile.batch_year), ...classes.map((c) => c.subject)])];

  /** Saves new classes. Undo puts the old ones back. */
  const set = (next: Class[]) => save({ classes: next, shared });
  const undo = () => set(classes);

  function move(c: Class, to: Slotted, others: Partial<Class> = {}) {
    const base = classes.map((x) => (x.id === c.id ? { ...x, ...others } : x));
    const where = `${c.subject} moved to ${DAYS[to.day - 1]}, ${clock(to.start)}`;
    const text = to.day === c.day && to.start === c.start ? `${c.subject} now ends at ${clock(to.end)}` : where;
    set(moveClass(base, c.id, to, week, false));
    if (c.week) return notify(`${text}, just this week`, undo);
    notify(`${text}, every week`, undo, {
      label: "Just this week",
      run: () => {
        set(moveClass(base, c.id, to, week, true));
        notify(`${text}, just this week`, undo);
      },
    });
  }

  function saveForm({ days, ...input }: ClassInput): string | null {
    const c = form?.editing;
    for (const day of days) {
      const taken = clash(classes, { id: c?.id ?? "", day, start: input.start, end: input.end, week: c?.week }, week);
      if (taken) return `${DAYS[day - 1]}, ${clock(taken.start)} already has ${taken.subject}.`;
    }
    if (c) {
      const to = { day: days[0], start: input.start, end: input.end };
      const details = { subject: input.subject, room: input.room };
      if (to.day !== c.day || to.start !== c.start || to.end !== c.end) {
        move({ ...c, ...details }, to, details);
      } else if (details.subject !== c.subject || details.room !== c.room) {
        set(classes.map((x) => (x.id === c.id || x.of === c.id ? { ...x, ...details } : x)));
        notify("Class updated", undo);
      }
    } else {
      if (classes.length + days.length > MAX_CLASSES) return `A timetable can hold ${MAX_CLASSES} classes.`;
      set([...classes, ...days.map((day) => ({ id: newId(), day, ...input }))]);
      notify(days.length > 1 ? `${input.subject} added on ${days.length} days` : `${input.subject} added`, undo);
    }
    setForm(null);
    return null;
  }

  function share() {
    save({ classes, shared: !shared });
    notify(shared ? "No longer shared" : `Shared with ${className}`, () => save({ classes, shared }));
  }

  const open = (c: Class) => setForm({ editing: c, slot: c });
  const editing = form?.editing;
  const dialog = form && (
    <ClassForm
      subjects={subjects}
      slot={form.slot}
      editing={editing}
      onSave={saveForm}
      onRemove={
        editing &&
        (() => {
          set(removeClass(classes, editing.id));
          notify(`${editing.subject} removed`, undo);
          setForm(null);
        })
      }
      onClose={() => setForm(null)}
    />
  );

  if (!classes.length)
    return (
      <Page>
        {offer && !ownInstead ? (
          <ClassOffer
            offer={offer}
            madeIn={className}
            onUse={() => {
              save({ classes: offer.classes, shared: false }, offer.id);
              notify("Copied. Changes you make are only yours.", () => save(mine, null));
            }}
            onOwn={() => {
              setOwnInstead(true);
              setForm({});
            }}
          />
        ) : (
          <EmptyState icon={CalendarDays} title="Build your week once" text="Add a class and it repeats every week, except on holidays and in mid-sems.">
            <button type="button" onClick={() => setForm({})} className={primary}>
              Add a class <Plus size={16} aria-hidden />
            </button>
          </EmptyState>
        )}
        {dialog}
      </Page>
    );

  const card = nextCard(classes, dates, now);
  const ShareIcon = shared ? Check : ExternalLink;
  const shareText = shared ? "Shared with your class" : "Share with your class";
  // "Other" covers many branches, so there's no one class to share with.
  const canShare = profile.branch !== "other";
  const view = { classes, shown, week, dates, now, next: card ?? undefined, onOpen: open, onMove: move };

  return (
    <Page
      actions={
        <div className="flex gap-3">
          {canShare && (
            <button type="button" aria-pressed={shared} onClick={share} className={`${secondary} max-lg:hidden`}>
              {shareText} <ShareIcon size={16} aria-hidden />
            </button>
          )}
          <button type="button" onClick={() => setForm({})} className={primary}>
            <span>
              Add<span className="max-sm:sr-only"> a class</span>
            </span>
            <Plus size={16} aria-hidden />
          </button>
        </div>
      }
    >
      <DayView {...view}>
        <section
          aria-label="Next class"
          className="grid gap-4 rounded-2xl border border-line bg-ink-2 p-5 sm:p-8 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-center lg:gap-8"
        >
          {card ? (
            <>
              <div className="grid min-w-0 justify-items-start gap-3">
                <span className="rounded-full bg-jade/16 px-3 py-1 text-small font-semibold text-jade">{card.tag}</span>
                <p className="max-w-full font-mono text-big font-bold tracking-tight break-words max-sm:hyphens-auto">{card.subject}</p>
                <p className="text-ink-soft">{card.when}</p>
              </div>
              <div className="grid min-w-0 gap-1">
                <p className="text-small text-ink-soft">After that</p>
                <p className="font-medium break-words">{card.after.title}</p>
                <p className="text-small text-ink-soft">{card.after.text}</p>
              </div>
            </>
          ) : (
            <div className="grid gap-3">
              <p className="font-mono text-big font-bold tracking-tight">No classes left</p>
              <p className="text-ink-soft">That’s all for this semester.</p>
            </div>
          )}
        </section>
      </DayView>
      <WeekGrid {...view} onAdd={(slot) => setForm({ slot })} />

      {canShare && (
        <button
          type="button"
          aria-pressed={shared}
          onClick={share}
          className="inline-flex min-h-11 items-center gap-2 justify-self-start text-small font-semibold lg:hidden"
        >
          <ShareIcon size={16} aria-hidden className="text-ink-soft" /> {shareText}
        </button>
      )}
      {dialog}
    </Page>
  );
}

/** Shown on a first visit when a classmate has shared theirs. */
function ClassOffer({ offer, madeIn, onUse, onOwn }: { offer: Offer; madeIn: string; onUse: () => void; onOwn: () => void }) {
  const days = DAYS.map((name, i) => ({
    name,
    subjects: offer.classes
      .filter((c) => c.day === i + 1)
      .sort((a, b) => a.start - b.start)
      .map((c) => c.subject),
  })).filter((d) => d.subjects.length);
  const more = days.length - 3;

  return (
    <section className="grid gap-6 rounded-2xl border border-line bg-ink-2 p-5 sm:p-8">
      <div className="grid gap-2">
        <h2 className="font-mono text-heading font-semibold">Your class already has one</h2>
        <p className="text-ink-soft">
          Made by a classmate in {madeIn}.{offer.students > 1 && ` ${offer.students} students use it.`} You get your own copy to change.
        </p>
      </div>
      <dl className="grid gap-2 text-small">
        {days.slice(0, 3).map((d) => (
          <div key={d.name} className="flex gap-4">
            <dt className="font-mono font-semibold text-jade">{d.name}</dt>
            <dd className="min-w-0 flex-1 break-words">{d.subjects.join(", ")}</dd>
          </div>
        ))}
        {more > 0 && <div className="text-ink-soft">and {more} more {more === 1 ? "day" : "days"}</div>}
      </dl>
      <div className="flex gap-3 max-sm:flex-col">
        <button type="button" onClick={onUse} className={primary}>
          Use this timetable <Check size={16} aria-hidden />
        </button>
        <button type="button" onClick={onOwn} className={secondary}>
          Build my own
        </button>
      </div>
    </section>
  );
}
