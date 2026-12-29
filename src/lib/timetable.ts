// A student's weekly classes, and what's on when. Days are "YYYY-MM-DD" and
// times are minutes after midnight, both in India time.
import { branches, type Slot } from "@/data/curriculum";
import { SEMESTER } from "@/data/calendar";
import { currentSemester } from "./campus";
import { addDays, daysBetween, isDay, mondayOf, noClasses, shortDay, type TimelineDate } from "./dates";

/** One class, as saved in the `classes` column of the timetables table. */
export type Class = {
  id: string;
  subject: string;
  /** Monday is 1, Saturday is 6. */
  day: number;
  start: number;
  end: number;
  room?: string;
  /** Only in the week starting this Monday. Left out when it repeats. */
  week?: string;
  /** With `week`: the repeating class it was moved from. */
  of?: string;
  /** Mondays of weeks this class isn't held in its usual slot. */
  skips?: string[];
};

export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const EARLIEST = 6 * 60;
export const LATEST = 22 * 60;
export const SHORTEST = 20;
export const MAX_CLASSES = 100;

export const newId = () => Math.random().toString(36).slice(2, 10);

/** Reads saved classes, leaving out anything malformed. A classmate's timetable
 *  comes through here too, so nothing in it is trusted. */
export function readClasses(value: unknown): Class[] {
  if (!Array.isArray(value)) return [];
  const text = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : undefined);
  const monday = (v: unknown) => (typeof v === "string" && isDay(v) && mondayOf(v) === v ? v : undefined);
  return value.slice(0, MAX_CLASSES).flatMap((c): Class[] => {
    const subject = text(c?.subject, 80);
    const id = text(c?.id, 20);
    const whole = [c?.day, c?.start, c?.end].every(Number.isInteger);
    if (!subject || !id || !whole || c.day < 1 || c.day > 6) return [];
    if (c.start < EARLIEST || c.end > LATEST || c.end - c.start < SHORTEST) return [];
    const skips = Array.isArray(c.skips) ? c.skips.filter(monday) : [];
    return [
      {
        id,
        subject,
        day: c.day,
        start: c.start,
        end: c.end,
        room: text(c.room, 40),
        week: monday(c.week),
        of: text(c.of, 20),
        skips: skips.length ? skips : undefined,
      },
    ];
  });
}

/** What's in the grid in the week starting `week`, in order. */
export function classesIn(classes: Class[], week: string) {
  return classes
    .filter((c) => (c.week ? c.week === week : !c.skips?.includes(week)))
    .sort((a, b) => a.day - b.day || a.start - b.start);
}

/** The class already in that slot, if any. A repeating class must fit every week. */
export function clash(classes: Class[], slot: Pick<Class, "id" | "day" | "start" | "end" | "week">, week: string) {
  const others = slot.week ? classesIn(classes, slot.week) : classes.filter((c) => !c.week || c.week >= week);
  return others.find((c) => c.id !== slot.id && c.of !== slot.id && c.day === slot.day && c.start < slot.end && slot.start < c.end);
}

export type Slotted = Pick<Class, "day" | "start" | "end">;

/** Moves a class for good, or only within `week`. */
export function moveClass(classes: Class[], id: string, to: Slotted, week: string, justThisWeek: boolean): Class[] {
  const c = classes.find((x) => x.id === id);
  if (!c) return classes;
  if (!justThisWeek || c.week) return classes.map((x) => (x.id === id ? { ...x, ...to } : x));
  return [
    ...classes.map((x) => (x.id === id ? { ...x, skips: [...(x.skips ?? []), week] } : x)),
    { id: newId(), subject: c.subject, room: c.room, ...to, week, of: c.id },
  ];
}

/** Removes a class, along with its one-week moves. */
export function removeClass(classes: Class[], id: string) {
  return classes.filter((c) => c.id !== id && c.of !== id);
}

/** The time now in India. */
export function nowInIndia(ms: number) {
  const d = new Date(ms + 5.5 * 60 * 60 * 1000);
  return { day: d.toISOString().slice(0, 10), minutes: d.getUTCHours() * 60 + d.getUTCMinutes() };
}
export type Now = ReturnType<typeof nowInIndia>;

/** The week to show: this one, or the nearest with classes. On Sundays, the next. */
export function weekToShow(dates: TimelineDate[], today: string) {
  const begin = dates.find((d) => d.role === "classes-begin")?.from;
  const end = dates.find((d) => d.role === "classes-end")?.from;
  const day = addDays(today, 1); // Sunday counts with the Monday after it.
  if (begin && day < begin) return mondayOf(begin);
  if (end && today > end) return mondayOf(end);
  return mondayOf(day);
}

/** That day's classes, in order. None on holidays, in mid-sems, or outside the semester. */
export function classesOn(classes: Class[], dates: TimelineDate[], date: string) {
  if (noClasses(dates, date)) return [];
  const monday = mondayOf(date);
  return classesIn(classes, monday).filter((c) => c.day === daysBetween(monday, date) + 1);
}

export type Held = { date: string; c: Class };

/** Every class still to come or on now, looking up to `days` ahead. */
export function comingUp(classes: Class[], dates: TimelineDate[], now: Now, days = 200): Held[] {
  const held: Held[] = [];
  // Four classes are enough for the card, once they span more than one day.
  for (let i = 0; i < days && !(held.length > 3 && held[0].date !== held.at(-1)!.date); i++) {
    const date = addDays(now.day, i);
    for (const c of classesOn(classes, dates, date)) {
      if (i > 0 || c.end > now.minutes) held.push({ date, c });
    }
  }
  return held;
}

/** The words on the big card: what's next, when, and what follows it. */
export function nextCard(classes: Class[], dates: TimelineDate[], now: Now) {
  const [next, ...rest] = comingUp(classes, dates, now);
  if (!next) return null;
  const today = next.date === now.day;
  const wait = next.c.start - now.minutes;
  const tag = today ? (wait <= 0 ? "On now" : `In ${duration(wait)}`) : dayName(next.date, now.day, true);

  const after = rest[0];
  const same = after?.date === next.date;
  return {
    id: next.c.id,
    date: next.date,
    tag,
    subject: next.c.subject,
    when: place(range(next.c.start, next.c.end), next.c.room),
    after: same
      ? { title: after.c.subject, text: place(clock(after.c.start), after.c.room) }
      : {
          title: today ? "Nothing else today" : "Nothing else that day",
          text: after ? `Next is ${dayName(after.date, now.day)} at ${clock(after.c.start)}` : "That’s the last class this semester",
        },
  };
}

function dayName(day: string, today: string, start = false) {
  if (day === addDays(today, 1)) return start ? "Tomorrow" : "tomorrow";
  return shortDay(day);
}
/** "8 minutes", or "2 hr 40 min" */
export function duration(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (!h) return m === 1 ? "1 minute" : `${m} minutes`;
  return m ? `${h} hr ${m} min` : h === 1 ? "1 hour" : `${h} hours`;
}
const place = (time: string, room?: string) => (room ? `${time}, ${room}` : time);

const half = (t: number) => (t % 1440 < 720 ? "am" : "pm");
const digits = (t: number) => `${Math.floor(t / 60) % 12 || 12}:${String(t % 60).padStart(2, "0")}`;
/** "2:00 pm" */
export const clock = (t: number) => `${digits(t)} ${half(t)}`;
/** "2 pm" */
export const hour = (t: number) => `${Math.floor(t / 60) % 12 || 12} ${half(t)}`;
/** "2:00 to 3:00 pm", or "11:00 am to 12:00 pm" */
export const range = (a: number, b: number) => (half(a) === half(b) ? `${digits(a)} to ${clock(b)}` : `${clock(a)} to ${clock(b)}`);

/** "14:30", for time fields. */
export const toField = (t: number) => `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
export function fromField(v: string) {
  const [h, m] = v.split(":").map(Number);
  return Number.isInteger(h) && Number.isInteger(m) ? h * 60 + m : NaN;
}

/** The semester a student is in during the one calendar.ts describes. */
export function semesterOf(batchYear: number) {
  return currentSemester(batchYear, Date.parse(`${SEMESTER.from}T00:00:00Z`));
}

/** This semester's subjects, for the Add a class form. Empty when we don't have the list yet. */
export function subjectsFor(branch: string, batchYear: number): string[] {
  const n = semesterOf(batchYear);
  const slots: Slot[] = branches.find((b) => b.id === branch)?.semesters.find((s) => s.n === n)?.slots ?? [];
  return slots.filter((s) => s.kind !== "other").map((s) => s.title);
}
