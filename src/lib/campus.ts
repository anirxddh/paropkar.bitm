// Campuses, hostels and branches, and working out which semester someone is in.
import { CAMPUSES, type Campus } from "./resources";

export type Hostel = { id: string; label: string };

/** "Hostel 1" to "Hostel n", stored as "hostel-1" to "hostel-n". */
const numbered = (n: number): Hostel[] =>
  Array.from({ length: n }, (_, i) => ({ id: `hostel-${i + 1}`, label: `Hostel ${i + 1}` }));

// Everyone's last option, on every campus that has hostels.
export const OFF_CAMPUS = "off-campus";
const offCampus: Hostel = { id: OFF_CAMPUS, label: "I live off campus" };

// To rename a hostel, change its `label`. Never change an `id`: it is saved in
// student profiles. A campus with an empty list is never asked for a hostel.
export const HOSTELS: Record<Campus, Hostel[]> = {
  mesra: [...numbered(14), offCampus],
  deoghar: [
    { id: "boys-1", label: "Boys’ Hostel 1" },
    { id: "boys-2", label: "Boys’ Hostel 2" },
    { id: "girls-1", label: "Girls’ Hostel" },
    offCampus,
  ],
  patna: [...numbered(4), offCampus], // TODO: confirm the count with a Patna student.
  jaipur: [],
  noida: [],
};

/** A campus's hostels, for a campus id that came from a form or the database. */
export function hostelsAt(campus: string): Hostel[] {
  return HOSTELS[campus as Campus] ?? [];
}

// Labels are safe to edit. A new id must also be allowed by the `branch` check
// on the profiles table, which needs a migration.
export const BRANCHES = [
  { id: "cse", label: "CSE" },
  { id: "ece", label: "ECE" },
  { id: "eee", label: "EEE" },
  { id: "mech", label: "MECH" },
  { id: "other", label: "Other" },
] as const;

export function hostelLabel(campus: string, id: string | null) {
  return hostelsAt(campus).find((h) => h.id === id)?.label ?? null;
}

export function branchLabel(id: string) {
  return BRANCHES.find((b) => b.id === id)?.label ?? id;
}

/** Odd semesters run July to December, even ones January to June (India time). */
export function currentSemester(joined: number, now = Date.now()) {
  const ist = new Date(now + 5.5 * 60 * 60 * 1000);
  const n = (ist.getUTCFullYear() - joined) * 2 + (ist.getUTCMonth() >= 6 ? 1 : 0);
  return Math.min(8, Math.max(1, n));
}

/** Joining years on offer, newest first. Eight covers late finishers. */
export function joiningYears(now = Date.now()) {
  const year = new Date(now).getFullYear();
  return Array.from({ length: 8 }, (_, i) => year - i);
}

export type ProfileFields = { name: string; campus: string; branch: string; batch_year: number };

/** Checks whichever profile fields are given. Returns what's wrong, or null. */
export function profileError(p: Partial<ProfileFields>) {
  if (p.name !== undefined && (p.name.length < 1 || p.name.length > 80)) return "Enter your name (up to 80 characters).";
  if (p.campus !== undefined && !CAMPUSES.some((c) => c.id === p.campus)) return "Pick your campus.";
  if (p.branch !== undefined && !BRANCHES.some((b) => b.id === p.branch)) return "Pick your branch.";
  if (p.batch_year !== undefined && (!Number.isInteger(p.batch_year) || p.batch_year < 2015 || p.batch_year > 2040))
    return "Pick the year you joined.";
  return null;
}
