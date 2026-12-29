"use client";

import { FileText, FileUp, LoaderCircle, Minimize2 } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { notify } from "@/components/ui/Notice";
import { Sheet } from "@/components/ui/Sheet";
import { field, label, pillRadio, primary, secondary } from "@/components/ui/styles";
import { COMPRESS_OFFER_BYTES, EXAMS, MAX_UPLOAD_BYTES, campusLabel, formatBytes, type Kind } from "@/lib/resources";
import { refreshMe, useMe } from "@/lib/supabase/use-me";

/** One version of the file the student might upload: as picked, or shrunk. */
type Candidate = { blob: Blob; size: number; sha256: string; pages: number | null };

type Phase =
  | { at: "idle" }
  | { at: "reading" }
  | { at: "compressing"; done: number; total: number }
  | { at: "uploading"; pct: number }
  | { at: "saving" };

const WORDS = {
  notes: { button: "Upload notes", title: "Share your notes", send: "Share notes" },
  guide: { button: "Upload a guide", title: "Share a guide", send: "Share guide" },
  pyq: { button: "Upload a paper", title: "Share a question paper", send: "Share paper" },
} as const;

type Props = { code: string; subject: string; kind: Kind; professors: string[] };

export function UploadButton(props: Props) {
  const me = useMe();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  if (me === null || (me && me.profile === null)) {
    const next = encodeURIComponent(pathname);
    return (
      <Link href={me ? `/welcome?next=${next}` : `/signin?next=${next}`} className={primary}>
        {me ? "Finish your profile to upload" : "Sign in to upload"} <FileUp size={16} aria-hidden />
      </Link>
    );
  }

  return (
    <>
      <button type="button" disabled={!me?.profile} onClick={() => setOpen(true)} className={primary}>
        {WORDS[props.kind].button} <FileUp size={16} aria-hidden />
      </button>
      {open && me?.profile && <UploadForm {...props} campus={me.profile.campus} onClose={() => setOpen(false)} />}
    </>
  );
}

function UploadForm({ code, subject, kind, professors, campus, onClose }: Props & { campus: string; onClose: () => void }) {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>({ at: "idle" });
  const [error, setError] = useState<string | null>(null);
  const [duplicate, setDuplicate] = useState<{ title: string; subject_code: string } | null>(null);
  const [original, setOriginal] = useState<Candidate | null>(null);
  const [fileName, setFileName] = useState("");
  const [small, setSmall] = useState<Candidate | null>(null);
  const [useSmall, setUseSmall] = useState(false);
  const [title, setTitle] = useState("");
  const [exam, setExam] = useState("");
  const [year, setYear] = useState("");
  const abort = useRef<AbortController | null>(null);

  const paper = kind === "pyq";
  const thisYear = new Date().getFullYear();
  const recent = Array.from({ length: paper ? 5 : 3 }, (_, i) => String(thisYear - i));
  const older = Array.from({ length: 10 }, (_, i) => String(thisYear - recent.length - i));
  const busy = phase.at !== "idle";
  const chosen = useSmall && small ? small : original;

  useEffect(() => () => abort.current?.abort(), []);

  async function pick(file: File | undefined) {
    setError(null);
    setDuplicate(null);
    setOriginal(null);
    setSmall(null);
    setUseSmall(false);
    if (!file) return;
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf"))
      return setError("Only PDF files can be shared.");
    if (file.size > MAX_UPLOAD_BYTES)
      return setError(`That file is ${formatBytes(file.size)}. Files can be up to 50 MB.`);

    setPhase({ at: "reading" });
    try {
      const data = await file.arrayBuffer();
      const head = new TextDecoder("latin1").decode(data.slice(0, 1024));
      if (!head.includes("%PDF-")) throw new Error("not a pdf");
      setOriginal(await describe(file, data));
      setFileName(file.name);
      setTitle((t) => t || niceTitle(file.name));
    } catch {
      setError("That file doesn't open as a PDF.");
    }
    setPhase({ at: "idle" });
  }

  async function shrink() {
    if (!original) return;
    setError(null);
    abort.current = new AbortController();
    setPhase({ at: "compressing", done: 0, total: original.pages ?? 0 });
    try {
      const { compressPdf } = await import("@/lib/compress-pdf");
      const bytes = await compressPdf(
        await original.blob.arrayBuffer(),
        (done, total) => setPhase({ at: "compressing", done, total }),
        abort.current.signal,
      );
      const blob = new Blob([bytes as BlobPart], { type: "application/pdf" });
      const c = await describe(blob, await blob.arrayBuffer());
      setSmall(c);
      setUseSmall(c.size < original.size * 0.85);
    } catch (e) {
      if ((e as Error).name !== "AbortError") setError("Couldn't shrink this file. You can still upload it as it is.");
    }
    setPhase({ at: "idle" });
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!chosen || busy) return;
    const form = new FormData(e.currentTarget);
    setPhase({ at: "uploading", pct: 0 });
    setError(null);
    setDuplicate(null);

    const fileFields = { code, kind, sha256: chosen.sha256, size: chosen.size };
    const sign = await post("/api/uploads/sign", fileFields);
    if (!sign.ok) {
      setPhase({ at: "idle" });
      if (sign.body.duplicate) return setDuplicate(sign.body.duplicate);
      return setError(sign.body.error ?? "Couldn't start the upload.");
    }

    try {
      await put(sign.body, chosen, (pct) => setPhase({ at: "uploading", pct }));
    } catch {
      setPhase({ at: "idle" });
      return setError("The upload stopped. Check your connection and try again.");
    }

    setPhase({ at: "saving" });
    const done = await post("/api/uploads/complete", {
      ...fileFields,
      pages: chosen.pages,
      title: form.get("title"),
      professor: form.get("professor"),
      exam,
      year,
    });
    if (!done.ok) {
      setPhase({ at: "idle" });
      return setError(done.body.error ?? "Couldn't save the upload.");
    }
    refreshMe();
    router.refresh();
    notify("Shared. Thank you!");
    onClose();
  }

  return (
    <Sheet
      title={WORDS[kind].title}
      sub={paper ? `${subject}, for all five campuses` : `${subject}, BIT ${campusLabel(campus)}`}
      // Closing would hide an upload that's already on its way.
      onClose={() => phase.at !== "uploading" && phase.at !== "saving" && onClose()}
    >
      <form onSubmit={submit} className="grid gap-5">
        <label
          className={`flex cursor-pointer items-center gap-3 rounded-xl border bg-ink p-4 transition hover:border-paper/40 has-focus-visible:border-marigold ${
            original ? "border-line" : "border-dashed border-paper/30"
          }`}
        >
          <input
            type="file"
            accept="application/pdf,.pdf"
            disabled={busy}
            onChange={(e) => pick(e.target.files?.[0])}
            className="sr-only"
          />
          <FileText size={22} aria-hidden className="shrink-0 text-marigold" />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium">{original ? fileName : "Pick a PDF"}</span>
            <span className="block text-small text-ink-soft">
              {original
                ? [original.pages && `${original.pages} ${original.pages === 1 ? "page" : "pages"}`, formatBytes(original.size)]
                    .filter(Boolean)
                    .join(", ")
                : "Up to 50 MB"}
            </span>
          </span>
          {original && <span className="text-small font-semibold">Change</span>}
        </label>

        {phase.at === "reading" && <Status text="Reading the file…" />}

        {original && original.size > COMPRESS_OFFER_BYTES && !small && phase.at !== "compressing" && (
          <div className="grid gap-3 rounded-xl border border-line bg-ink p-4 text-small">
            <p>
              This is a big file. Shrinking it makes it quicker to open on mobile data. Best for scanned or handwritten
              notes; text in the smaller copy can&apos;t be selected.
            </p>
            <button type="button" onClick={shrink} disabled={busy} className={`${secondary} justify-self-start`}>
              Try shrinking it <Minimize2 size={16} aria-hidden />
            </button>
          </div>
        )}

        {phase.at === "compressing" && (
          <div className="grid gap-2">
            <Status text={`Shrinking page ${phase.done} of ${phase.total || "…"}`} />
            <Bar pct={phase.total ? (phase.done / phase.total) * 100 : 0} />
            <button
              type="button"
              onClick={() => abort.current?.abort()}
              className="min-h-11 justify-self-start text-small font-semibold hover:text-marigold"
            >
              Stop
            </button>
          </div>
        )}

        {original && small && (
          <fieldset>
            <legend className={`${label} mb-2`}>Which copy?</legend>
            <div className="flex flex-wrap gap-2">
              {[
                { v: false, text: "As it is", c: original },
                { v: true, text: "Shrunk", c: small },
              ].map(({ v, text, c }) => (
                <label key={text}>
                  <input type="radio" name="version" checked={useSmall === v} onChange={() => setUseSmall(v)} className="peer sr-only" />
                  <span className={pillRadio}>
                    {text}, {formatBytes(c.size)}
                  </span>
                </label>
              ))}
            </div>
            {small.size >= original.size * 0.85 && (
              <p className="mt-2 text-small text-ink-soft">
                Shrinking didn&apos;t save much, so keeping it as it is makes sense.
              </p>
            )}
          </fieldset>
        )}

        {paper ? (
          <Pills
            legend="Exam"
            name="exam"
            required
            value={exam}
            onChange={setExam}
            options={Object.entries(EXAMS).map(([id, text]) => ({ id, text }))}
          />
        ) : (
          <label className="grid gap-2">
            <span className={label}>Title</span>
            <input
              name="title"
              required
              minLength={3}
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={kind === "notes" ? "Module 3 handwritten notes" : "How I prepared for this one"}
              className={field}
            />
          </label>
        )}

        {kind === "notes" && (
          <label className="grid gap-2">
            <span className={label}>Professor (optional)</span>
            <input name="professor" minLength={2} maxLength={60} list="professors" autoComplete="off" placeholder="Prof. " className={field} />
            <datalist id="professors">
              {professors.map((p) => (
                <option key={p} value={p} />
              ))}
            </datalist>
          </label>
        )}

        <Pills
          legend="Year"
          name="year"
          required={paper}
          value={year}
          onChange={setYear}
          options={[...recent.map((y) => ({ id: y, text: y })), ...(paper ? [] : [{ id: "", text: "Not sure" }])]}
        >
          {paper && (
            <select
              aria-label="Older year"
              value={older.includes(year) ? year : ""}
              onChange={(e) => setYear(e.target.value)}
              className={`min-h-11 rounded-lg border bg-ink-2 px-3 text-small focus:border-marigold ${
                older.includes(year) ? "border-marigold" : "border-line"
              }`}
            >
              <option value="">Older</option>
              {older.map((y) => (
                <option key={y}>{y}</option>
              ))}
            </select>
          )}
        </Pills>

        {phase.at === "uploading" && (
          <div className="grid gap-2">
            <Status text={`Uploading… ${Math.round(phase.pct)}%`} />
            <Bar pct={phase.pct} />
          </div>
        )}
        {phase.at === "saving" && <Status text="Checking the upload…" />}

        {duplicate && (
          <p role="status" className="rounded-xl border border-line bg-ink p-4 text-small">
            This exact file is already shared as <span className="font-semibold">“{duplicate.title}”</span>
            {duplicate.subject_code !== code ? ` under ${duplicate.subject_code}` : ""}. No need to upload it again.
          </p>
        )}
        {error && (
          <p role="alert" className="text-small text-marigold">
            {error}
          </p>
        )}

        <div className="grid gap-3">
          <button type="submit" disabled={busy || !chosen || (paper && (!exam || !year))} className={primary}>
            {WORDS[kind].send}{" "}
            {phase.at === "uploading" || phase.at === "saving" ? (
              <LoaderCircle size={16} aria-hidden className="animate-spin" />
            ) : (
              <FileUp size={16} aria-hidden />
            )}
          </button>
          <p className="text-center text-small text-ink-soft">
            {paper
              ? "Anyone can open it. Share only papers handed out in exams."
              : "Anyone can open it, and it's marked with your campus. Share only your own work."}
          </p>
        </div>
      </form>
    </Sheet>
  );
}

function Pills({
  legend,
  name,
  required,
  value,
  onChange,
  options,
  children,
}: {
  legend: string;
  name: string;
  required: boolean;
  value: string;
  onChange: (v: string) => void;
  options: { id: string; text: string }[];
  children?: React.ReactNode;
}) {
  return (
    <fieldset>
      <legend className={`${label} mb-2`}>{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label key={o.id}>
            <input
              type="radio"
              name={name}
              value={o.id}
              // "Older" years come from the menu next to these, so the browser can't check this by itself.
              required={required && !children}
              checked={value === o.id}
              onChange={() => onChange(o.id)}
              className="peer sr-only"
            />
            <span className={pillRadio}>{o.text}</span>
          </label>
        ))}
        {children}
      </div>
    </fieldset>
  );
}

function Status({ text }: { text: string }) {
  return (
    <p role="status" className="flex items-center gap-2 text-small text-ink-soft">
      <LoaderCircle size={15} aria-hidden className="animate-spin" /> {text}
    </p>
  );
}

function Bar({ pct }: { pct: number }) {
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-ink">
      <div className="h-full rounded-full bg-marigold transition-[width]" style={{ width: `${Math.min(100, pct)}%` }} />
    </div>
  );
}

async function describe(blob: Blob, data: ArrayBuffer): Promise<Candidate> {
  const digest = await crypto.subtle.digest("SHA-256", data);
  const sha256 = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
  let pages: number | null = null;
  try {
    const { PDFDocument } = await import("pdf-lib");
    const doc = await PDFDocument.load(data, { ignoreEncryption: true, updateMetadata: false });
    pages = doc.getPageCount();
  } catch {
    // Some valid PDFs trip pdf-lib; the page count is only a nice-to-have.
  }
  return { blob, size: blob.size, sha256, pages };
}

function niceTitle(filename: string) {
  return filename
    .replace(/\.pdf$/i, "")
    .replace(/[_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);
}

async function post(url: string, body: object) {
  const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const json = (await res.json().catch(() => ({}))) as {
    error?: string;
    url?: string;
    headers?: Record<string, string>;
    duplicate?: { title: string; subject_code: string };
  };
  return { ok: res.ok, status: res.status, body: json };
}

/** PUT with progress events, which fetch() can't report for uploads. */
function put(
  { url, headers }: { url?: string; headers?: Record<string, string> },
  file: Candidate,
  onProgress: (pct: number) => void,
) {
  return new Promise<void>((resolve, reject) => {
    if (!url || !headers) return reject(new Error("not signed"));
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("content-type", "application/pdf");
    // The signature covers the file's hash: storage rejects any other file.
    for (const [name, value] of Object.entries(headers)) xhr.setRequestHeader(name, value);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress((e.loaded / e.total) * 100);
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(String(xhr.status))));
    xhr.onerror = () => reject(new Error("network"));
    xhr.send(file.blob);
  });
}
