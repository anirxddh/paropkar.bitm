// Limits, labels and the row shape for uploads, shared by browser and server.
// Labels are safe to edit. The ids and keys are saved in the database: adding or
// changing one also needs a migration for the matching `check` in supabase/migrations.

/** Also enforced by the `size_bytes` check in the database. */
export const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;
/** Above this size the upload dialog offers to shrink the PDF first. */
export const COMPRESS_OFFER_BYTES = 5 * 1024 * 1024;

export const CAMPUSES = [
  { id: "mesra", label: "Mesra" },
  { id: "deoghar", label: "Deoghar" },
  { id: "jaipur", label: "Jaipur" },
  { id: "noida", label: "Noida" },
  { id: "patna", label: "Patna" },
] as const;
export type Campus = (typeof CAMPUSES)[number]["id"];

export const KINDS = {
  notes: "Notes",
  guide: "Guide",
  pyq: "Question paper",
} as const;
export type Kind = keyof typeof KINDS;

export const EXAMS = {
  mid: "Mid-sem",
  end: "End-sem",
  quiz: "Quiz",
  other: "Other",
} as const;
export type Exam = keyof typeof EXAMS;

export const REPORT_REASONS = {
  "wrong-subject": "Wrong subject",
  unreadable: "Can't read it",
  spam: "Spam or not study material",
  copyright: "Copyright problem",
  other: "Something else",
} as const;
export type ReportReason = keyof typeof REPORT_REASONS;

export type Resource = {
  id: string;
  subject_code: string;
  kind: Kind;
  title: string;
  campus: Campus;
  exam: Exam | null;
  year: number | null;
  professor: string | null;
  size_bytes: number;
  pages: number | null;
  upvotes: number;
  created_at: string;
};

export const RESOURCE_COLUMNS =
  "id, subject_code, kind, title, campus, exam, year, professor, size_bytes, pages, upvotes, created_at";

export function fileKey(kind: Kind, code: string, sha256: string) {
  return `${kind}/${code}/${sha256}.pdf`;
}

/** Where a file opens: our own link, which redirects to a temporary one. */
export function fileUrl(id: string) {
  return `/files/${id}`;
}

export function formatBytes(n: number) {
  if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

export function campusLabel(id: string) {
  return CAMPUSES.find((c) => c.id === id)?.label ?? id;
}

/** "End-sem 2026": papers are named by what they are, not by the uploader. */
export function paperTitle(exam: Exam, year: number) {
  return `${exam === "other" ? "Question paper" : EXAMS[exam]} ${year}`;
}

/** Cache tag for one subject's list, cleared when someone uploads or votes. */
export function resourcesTag(code: string) {
  return `resources:${code}`;
}
