import { notFound } from "next/navigation";
import { branches, courseTitle, getBranch, getCourse, getSemester, isValidSemester, semesterCodes } from "./curriculum";

/** Every branch/semester/course path that a semester page links to. */
export function subjectParams() {
  return branches.flatMap((b) =>
    b.semesters.flatMap((sem) =>
      semesterCodes(sem).map((code) => ({ branch: b.id, sem: String(sem.n), code })),
    ),
  );
}

let codes: Set<string> | undefined;

/** Every course code any branch lists, for checking uploads on the server. */
export function isKnownCourse(code: string) {
  codes ??= new Set(subjectParams().map((p) => p.code));
  return codes.has(code);
}

/** Resolve route params to a subject, or 404 if the course isn't in that semester. */
export function resolveSubject(p: { branch: string; sem: string; code: string }) {
  const branch = getBranch(p.branch);
  if (!branch || !isValidSemester(p.sem)) notFound();
  const sem = getSemester(branch, p.sem);
  const code = p.code.toUpperCase();
  if (!sem || !semesterCodes(sem).includes(code)) notFound();

  const slot = sem.slots.find((s) => ("code" in s ? s.code === code : s.options.includes(code)));

  return {
    branch,
    sem,
    code,
    title: courseTitle(code, sem),
    course: getCourse(code),
    credits: slot?.credits ?? null,
    base: `/learn/${branch.id}/${sem.n}/${code}`,
  };
}
