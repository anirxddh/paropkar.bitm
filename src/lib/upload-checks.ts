import { CAMPUSES, EXAMS, KINDS, MAX_UPLOAD_BYTES, type Campus, type Exam, type Kind } from "./resources";
import { isKnownCourse } from "./subject";

export type FileFields = { code: string; kind: Kind; sha256: string; size: number };
export type MetaFields = { title: string; campus: Campus; exam: Exam | null; year: number | null; pages: number | null };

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
  const title = String(body.title ?? "").trim().replace(/\s+/g, " ");
  const campus = String(body.campus ?? "") as Campus;
  const examRaw = body.exam ? String(body.exam) : null;
  const yearRaw = body.year ? Number(body.year) : null;
  const pagesRaw = body.pages ? Number(body.pages) : null;
  const thisYear = new Date().getFullYear();

  if (title.length < 3 || title.length > 120) return fail("Give it a title (3 to 120 characters).");
  if (!CAMPUSES.some((c) => c.id === campus)) return fail("Pick a campus.");

  let exam: Exam | null = null;
  if (kind === "pyq") {
    if (!examRaw || !Object.hasOwn(EXAMS, examRaw)) return fail("Pick which exam this paper is from.");
    exam = examRaw as Exam;
    if (yearRaw === null) return fail("Pick the exam year.");
  }
  if (yearRaw !== null && (!Number.isInteger(yearRaw) || yearRaw < 2000 || yearRaw > thisYear))
    return fail("Pick a valid year.");

  const pages = pagesRaw !== null && Number.isInteger(pagesRaw) && pagesRaw > 0 && pagesRaw <= 5000 ? pagesRaw : null;
  return { ok: true as const, value: { title, campus, exam, year: yearRaw, pages } satisfies MetaFields };
}

export function json(status: number, body: object) {
  return Response.json(body, { status });
}
