// Works out the Semester Timeline from the dates in src/data/calendar.ts and the
// changes students have made to them. Days are "YYYY-MM-DD" strings in India
// time, so they compare as text and no visitor's time zone can shift them.
import { HOLIDAYS, SEMESTER, SEMESTER_DATES, type CalendarDate } from "@/data/calendar";
import { campusLabel, type Campus } from "./resources";

/** What a student can add or change. Events have their own page. */
export const CHANGE_KINDS = { holiday: "Holiday", exam: "Exam", term: "Class dates" } as const;
export type ChangeKind = keyof typeof CHANGE_KINDS;

/** One row of the date_changes table. */
export type DateChange = {
  id: string;
  kind: ChangeKind;
  title: string;
  from_date: string;
  to_date: string;
  campus: Campus | null;
  notice_url: string;
  status: "new" | "checked";
  created_at: string;
};
export const CHANGE_COLUMNS = "id, kind, title, from_date, to_date, campus, notice_url, status, created_at";
export const DATES_TAG = "dates";

/** A date as shown: always with a last day, and with the change that set it. */
export type TimelineDate = CalendarDate & { to: string; change?: DateChange };

const DAY = 86_400_000;
const utc = (day: string) => Date.parse(`${day}T00:00:00Z`);

export function todayInIndia(now = Date.now()) {
  return new Date(now + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export function addDays(day: string, n: number) {
  return new Date(utc(day) + n * DAY).toISOString().slice(0, 10);
}

export function daysBetween(a: string, b: string) {
  return Math.round((utc(b) - utc(a)) / DAY);
}

/** True for a real day written as YYYY-MM-DD. */
export function isDay(v: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(utc(v)) && addDays(v, 0) === v;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = "January February March April May June July August September October November December".split(" ");

/** The Monday of that day's week. */
export function mondayOf(day: string) {
  return addDays(day, -((new Date(utc(day)).getUTCDay() + 6) % 7));
}

/** "Tue 23" */
export function weekday(day: string) {
  const d = new Date(utc(day));
  return `${WEEKDAYS[d.getUTCDay()]} ${d.getUTCDate()}`;
}
/** "Tue 23 Feb" */
export function shortDay(day: string) {
  return `${weekday(day)} ${monthName(day).slice(0, 3)}`;
}
export function monthName(day: string) {
  return MONTHS[Number(day.slice(5, 7)) - 1];
}

const nameKey = (title: string) => title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/**
 * The dates for one campus, in order. A change with the same name replaces the
 * date; a new name adds one. Changes for one campus win over those for all five.
 * Without a campus (signed out), only dates shared by all five are included.
 */
export function datesFor(campus: string | undefined, changes: DateChange[]): TimelineDate[] {
  const applies = (c?: string | null) => !c || c === campus;
  const dates = new Map<string, TimelineDate>();
  for (const d of [...SEMESTER_DATES, ...HOLIDAYS]) if (applies(d.campus)) dates.set(nameKey(d.title), { ...d, to: d.to ?? d.from });

  const inOrder = changes
    .filter((c) => applies(c.campus))
    .sort((a, b) => Number(Boolean(a.campus)) - Number(Boolean(b.campus)) || a.created_at.localeCompare(b.created_at));
  for (const c of inOrder) {
    const key = nameKey(c.title);
    // The note goes, because it was written about the old date.
    const old = { ...dates.get(key), note: undefined };
    dates.set(key, { ...old, title: old.title ?? c.title, kind: c.kind, from: c.from_date, to: c.to_date, campus: c.campus ?? undefined, change: c });
  }
  return [...dates.values()].sort((a, b) => a.from.localeCompare(b.from));
}

export type Filter = "all" | "exams" | "holidays";

export function filterDates(dates: TimelineDate[], filter: Filter) {
  if (filter === "exams") return dates.filter((d) => d.kind === "exam");
  if (filter === "holidays") return dates.filter((d) => d.kind === "holiday");
  return dates.filter((d) => !d.staffOnly && d.to >= SEMESTER.from && d.from <= SEMESTER.to);
}

/** The line under a date's title. */
export function describe(d: TimelineDate) {
  const till = d.to > d.from ? `till ${shortDay(d.to)}` : "";
  const only = d.campus ? `BIT ${campusLabel(d.campus)} only` : "";
  let first: string;
  if (d.staffOnly) first = "Classes as usual";
  else if (d.kind === "holiday") first = till ? `Holiday, ${till}` : "Holiday";
  else first = till && `T${till.slice(1)}`;

  const parts = [first, d.moon && "May shift with the moon", d.note, only].filter((p): p is string => Boolean(p));
  if (!parts.length) return "Every campus";
  return parts.length === 1 ? parts[0] : parts.map((p) => p.replace(/\.?$/, ".")).join(" ");
}

/** Why there are no classes that day ("Holi", "Mid-sems"), or null when there are. */
export function noClasses(dates: TimelineDate[], day: string): string | null {
  const begin = dates.find((d) => d.role === "classes-begin");
  const end = dates.find((d) => d.role === "classes-end");
  if (begin && day < begin.from) return `Classes begin on ${shortDay(begin.from)}`;
  if (end && day > end.to) return "Classes are over";
  const off = dates.find((d) => d.from <= day && day <= d.to && (d.role === "mid-sems" || (d.kind === "holiday" && !d.staffOnly)));
  return off ? (off.role === "mid-sems" ? "Mid-sems" : off.title) : null;
}

export type Weeks = { total: number; current: number | null; midSems: number[] };

/** Teaching weeks run Monday to Sunday, from the week classes begin. */
export function weeksOf(dates: TimelineDate[], today: string): Weeks | null {
  const begin = dates.find((d) => d.role === "classes-begin")?.from;
  const end = dates.find((d) => d.role === "classes-end")?.from;
  if (!begin || !end || end < begin) return null;
  const monday = mondayOf(begin);
  const week = (day: string) => Math.floor(daysBetween(monday, day) / 7) + 1;

  const mid = dates.find((d) => d.role === "mid-sems");
  const midSems = mid ? Array.from({ length: week(mid.to) - week(mid.from) + 1 }, (_, i) => week(mid.from) + i) : [];
  return { total: week(end), current: today < begin || today > end ? null : week(today), midSems };
}

/** The line that says where in the semester today falls. */
export function whereWeAre(dates: TimelineDate[], today: string) {
  const w = weeksOf(dates, today);
  if (w?.current) return `Week ${w.current} of ${w.total}`;
  const begin = dates.find((d) => d.role === "classes-begin");
  return begin && today < begin.from ? "Classes haven’t started" : "Classes are over";
}

/** The big answer at the top: what's next, and how long is left. */
export function countdown(dates: TimelineDate[], today: string) {
  const exams = dates.filter((d) => d.kind === "exam");
  const name = (d: TimelineDate) => d.short ?? d.title;
  const They = (d: TimelineDate) => (name(d).endsWith("s") ? "They" : "It");

  const w = weeksOf(dates, today);
  const begin = dates.find((d) => d.role === "classes-begin");
  const place = w?.current
    ? `You’re in week ${w.current} of ${w.total}.`
    : begin && today < begin.from
      ? `Classes begin on ${shortDay(begin.from)}.`
      : "";

  const on = exams.filter((d) => d.from <= today && today <= d.to);
  const main = on.find((d) => d.role === "mid-sems" || d.role === "end-sems");
  if (main) {
    const text = today === main.to ? "Today is the last day." : `They run till ${shortDay(main.to)}.`;
    return { head: `${capital(name(main))} are on`, text: [text, place].filter(Boolean).join(" ") };
  }

  const next = exams.find((d) => d.from > today);
  if (!next) {
    if (on.length) return { head: `${capital(name(on[0]))} ${They(on[0]) === "They" ? "are" : "is"} on`, text: `Till ${shortDay(on[0].to)}.` };
    return { head: "No exams left", text: "That’s all for this semester. New dates go up when the college shares them." };
  }

  const days = daysBetween(today, next.from);
  const ongoing = on.map((d) => `${capital(name(d))} ${They(d) === "They" ? "are" : "is"} on till ${shortDay(d.to)}.`);
  return {
    head: `${days} ${days === 1 ? "day" : "days"} to ${name(next)}`,
    text: [`${They(next)} ${They(next) === "They" ? "start" : "starts"} on ${shortDay(next.from)}.`, ...ongoing, place].filter(Boolean).join(" "),
  };
}

const capital = (s: string) => s[0].toUpperCase() + s.slice(1);
