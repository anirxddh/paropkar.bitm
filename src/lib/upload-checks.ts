import { EXAMS, KINDS, MAX_UPLOAD_BYTES, paperTitle, type Exam, type Kind } from "./resources";
import { isKnownCourse } from "./subject";

export type FileFields = { code: string; kind: Kind; sha256: string; size: number };
export type MetaFields = {
  title: string;
  professor: string | null;
  exam: Exam | null;
  year: number | null;
  pages: number | null;
};

const fail = (error: string) => ({ ok: false as const, error });

export function checkFile(body: Record<string, unknown>) {
  const code = String(body.code ?? "").toUpperCase();
  const kind = String(body.kind ?? "") as Kind;
  const sha256 = String(body.sha256 ?? "");
  const size = Number(body.size);

  if (!isKnownCourse(code)) return fail("Unknown course code.");
  if (!Object.hasOwn(KINDS, kind)) return fail("Pick what kind of file this is.");
  if (!/^[0-9a-f]{64}$/.test(sha256)) return fail("File check failed. Pick the file again.");
  if (!Number.isInteger(size) || size < 1) return fail("That file is empty.");
  if (size > MAX_UPLOAD_BYTES) return fail("Files can be up to 50 MB.");
  return { ok: true as const, value: { code, kind, sha256, size } satisfies FileFields };
}

export function checkMeta(body: Record<string, unknown>, kind: Kind) {
  const thisYear = new Date().getFullYear();
  const year = body.year ? Number(body.year) : null;
  if (year !== null && (!Number.isInteger(year) || year < 2000 || year > thisYear)) return fail("Pick a valid year.");

  const pagesRaw = body.pages ? Number(body.pages) : null;
  const pages = pagesRaw !== null && Number.isInteger(pagesRaw) && pagesRaw > 0 && pagesRaw <= 5000 ? pagesRaw : null;

  if (kind === "pyq") {
    const exam = String(body.exam ?? "");
    if (!Object.hasOwn(EXAMS, exam)) return fail("Pick which exam this paper is from.");
    if (year === null) return fail("Pick the exam year.");
    const value: MetaFields = { title: paperTitle(exam as Exam, year), professor: null, exam: exam as Exam, year, pages };
    return { ok: true as const, value };
  }

  const title = tidy(body.title);
  if (title.length < 3 || title.length > 120) return fail("Give it a title (3 to 120 characters).");
  const professor = kind === "notes" ? tidy(body.professor) : "";
  if (professor && (professor.length < 2 || professor.length > 60)) return fail("Check the professor's name (2 to 60 characters).");
  const value: MetaFields = { title, professor: professor || null, exam: null, year, pages };
  return { ok: true as const, value };
}

function tidy(v: unknown) {
  return typeof v === "string" ? v.trim().replace(/\s+/g, " ") : "";
}

export function json(status: number, body: object) {
  return Response.json(body, { status });
}
