// Attendance sums. A subject's count is its marks, plus any fix typed in by hand.
import type { Class } from "./timetable";

/** Every campus asks for 75%. The sums below use it as 3 classes in every 4. */
export const TARGET = 75;

/** Present, absent, or cancelled. Cancelled classes count neither way. */
export type Status = "p" | "a" | "c";
/** Keyed by markKey. The subject is kept, so removing a class keeps its count. */
export type Marks = Record<string, [Status, string]>;
/** Attended and held, added on top of a subject's marks. */
export type Fixes = Record<string, [number, number]>;
/** What's saved in the attendance table. */
export type Attendance = { marks: Marks; fixes: Fixes };
/** A change to save. null removes a mark or fix. */
export type Patch = { marks?: Record<string, Marks[string] | null>; fixes?: Record<string, Fixes[string] | null> };

export const markKey = (date: string, c: Pick<Class, "id">) => `${date} ${c.id}`;

function merge<T>(old: Record<string, T>, patch: Record<string, T | null> = {}) {
  return Object.fromEntries(Object.entries({ ...old, ...patch }).filter(([, v]) => v !== null)) as Record<string, T>;
}
/** The same merge the save_attendance function does in the database. */
export function applyPatch(a: Attendance, patch: Patch): Attendance {
  return { marks: merge(a.marks, patch.marks), fixes: merge(a.fixes, patch.fixes) };
}

export type Count = { attended: number; held: number };
export type Subject = Count & { name: string };

/** Counts from the marks alone. A class renamed in the timetable takes its marks along. */
function countMarks(marks: Marks, classes: Class[]) {
  const names = new Map(classes.map((c) => [c.id, c.subject]));
  const counts = new Map<string, Count>();
  for (const [key, [status, was]] of Object.entries(marks)) {
    if (status === "c") continue;
    const name = names.get(key.slice(11)) ?? was;
    const n = counts.get(name) ?? { attended: 0, held: 0 };
    counts.set(name, { attended: n.attended + (status === "p" ? 1 : 0), held: n.held + 1 });
  }
  return counts;
}

/** Every subject in the timetable or already counted. Lowest first, uncounted last. */
export function subjects({ marks, fixes }: Attendance, classes: Class[]): Subject[] {
  const counts = countMarks(marks, classes);
  const names = new Set([...classes.map((c) => c.subject), ...counts.keys(), ...Object.keys(fixes)]);
  const inTimetable = new Set(classes.map((c) => c.subject));
  const share = (s: Count) => (s.held ? s.attended / s.held : 2);

  return [...names]
    .map((name) => {
      const n = counts.get(name) ?? { attended: 0, held: 0 };
      const [attended, held] = fixes[name] ?? [0, 0];
      // Changing an old mark after a fix could otherwise push these past their limits.
      const total = Math.max(0, n.held + held);
      return { name, held: total, attended: Math.min(total, Math.max(0, n.attended + attended)) };
    })
    .filter((s) => s.held || inTimetable.has(s.name))
    .sort((a, b) => share(a) - share(b) || b.held - a.held || a.name.localeCompare(b.name));
}

/** The fix that makes a subject's count what the student typed. null when the marks already say so. */
export function fixFor(name: string, to: Count, { marks }: Attendance, classes: Class[]): Fixes[string] | null {
  const n = countMarks(marks, classes).get(name) ?? { attended: 0, held: 0 };
  const fix: Fixes[string] = [to.attended - n.attended, to.held - n.held];
  return fix[0] || fix[1] ? fix : null;
}

/** Percentage, and what it means. null before any class is counted. */
export function standing({ attended, held }: Count) {
  if (!held) return null;
  const below = attended * 4 < held * 3;
  const exact = (attended / held) * 100;
  return {
    below,
    // Never rounds up to the target, or to a perfect 100, before it's reached.
    percent: below || attended < held ? Math.min(Math.round(exact), below ? TARGET - 1 : 99) : 100,
    /** Below: how many to attend in a row to reach 75%. */
    attend: Math.max(0, held * 3 - attended * 4),
    /** Otherwise: how many can be missed in a row while staying at 75%. */
    miss: below ? 0 : Math.floor((attended * 4 - held * 3) / 3),
  };
}
export type Standing = NonNullable<ReturnType<typeof standing>>;

/** "Attend the next 3", "Can miss 1", or "Don’t miss the next one" */
export function advice(s: Standing) {
  if (s.below) return s.attend === 1 ? "Attend the next one" : `Attend the next ${s.attend}`;
  return s.miss ? `Can miss ${s.miss}` : "Don’t miss the next one";
}
