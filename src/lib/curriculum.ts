import { branches, SEMESTER_COUNT, type Branch, type Semester, type Slot } from "@/data/curriculum";
import eceSyllabus from "@/data/syllabus/ece.json";

export type Module = { n: number; title: string; topics: string; hours: number | null };

export type Course = {
  code: string;
  title: string;
  credits: { L: number; T: number; P: number } | null;
  prerequisites: string | null;
  outcomes: string[];
  modules: Module[];
  experiments: string[];
  textbooks: string[];
  references: string[];
  sourcePage: number;
};

// Every course sheet parsed so far, keyed by course code. First-year sheets are
// the same in every branch's book, so one parsed book covers them for all.
const syllabus = eceSyllabus as unknown as Record<string, Course>;

export function getBranch(id: string): Branch | undefined {
  return branches.find((b) => b.id === id);
}

export function getSemester(branch: Branch, n: string | number): Semester | undefined {
  const num = Number(n);
  return branch.semesters.find((s) => s.n === num);
}

export function isValidSemester(n: string | number) {
  const num = Number(n);
  return Number.isInteger(num) && num >= 1 && num <= SEMESTER_COUNT;
}

export function getCourse(code: string): Course | undefined {
  return syllabus[code.toUpperCase()];
}

/** Course codes that open a subject page from this semester (electives' options included;
 *  projects and activity choices have no subject page). */
export function semesterCodes(sem: Semester): string[] {
  return sem.slots.flatMap((s) => ("options" in s ? s.options : s.kind === "other" ? [] : [s.code]));
}

export function semesterCredits(sem: Semester) {
  return sem.slots.reduce((sum, s) => sum + s.credits, 0);
}

export function slotHasSyllabus(slot: Slot) {
  return "code" in slot ? Boolean(getCourse(slot.code)) : slot.options.length > 0;
}

/** Title for a course code: the curriculum table's name, falling back to the sheet's. */
export function courseTitle(code: string, sem?: Semester) {
  const slot = sem?.slots.find((s) => "code" in s && s.code === code);
  if (slot) return slot.title;
  return getCourse(code)?.title ?? code;
}

export { branches, SEMESTER_COUNT };
