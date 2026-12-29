"use client";

import { Check, FileUp, LoaderCircle, Minimize2, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  CAMPUSES,
  COMPRESS_OFFER_BYTES,
  EXAMS,
  KINDS,
  MAX_UPLOAD_BYTES,
  formatBytes,
  type Kind,
} from "@/lib/resources";
import { createClient } from "@/lib/supabase/client";
import { useUserId } from "@/lib/supabase/use-user";

/** One version of the file the student might upload: as picked, or shrunk. */
type Candidate = { blob: Blob; size: number; sha256: string; pages: number | null };

type Phase =
  | { at: "idle" }
  | { at: "reading" }
  | { at: "compressing"; done: number; total: number }
  | { at: "uploading"; pct: number }
  | { at: "saving" }
  | { at: "done" };

const field =
  "w-full rounded-lg border border-line bg-ink px-4 py-3 text-small text-paper focus:border-marigold focus:outline-none";
const pill =
  "block rounded-lg border border-line px-3.5 py-2 text-small transition peer-checked:border-marigold peer-checked:bg-marigold peer-checked:text-ink peer-focus-visible:outline-2 peer-focus-visible:outline-marigold";
const primary =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-marigold px-5 py-3 font-mono text-small font-semibold text-ink transition hover:bg-marigold-hover disabled:cursor-not-allowed disabled:opacity-50";

export function UploadButton({ code, kinds }: { code: string; kinds: Kind[] }) {
  const userId = useUserId();
  const pathname = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const label = kinds.includes("pyq") ? "Upload a paper" : "Upload notes";

  if (userId === null) {
    return (
      <Link href={`/signin?next=${encodeURIComponent(pathname)}`} className={primary}>
        <FileUp size={16} aria-hidden /> Sign in to upload
      </Link>
    );
  }

  return (
    <>
      <button
        type="button"
        disabled={userId === undefined}
        onClick={() => {
          setOpen(true);
          dialog.current?.showModal();
        }}
        className={primary}
      >
        <FileUp size={16} aria-hidden /> {label}
      </button>
      <dialog
        ref={dialog}
        onClose={() => setOpen(false)}
        aria-labelledby="upload-title"
        className="m-auto max-h-[92dvh] w-[min(560px,calc(100vw-1.5rem))] overflow-y-auto rounded-2xl border border-line bg-ink-2 p-0 text-paper backdrop:bg-ink/80 backdrop:backdrop-blur-sm"
      >
        {open && userId && (
          <UploadForm code={code} kinds={kinds} userId={userId} onClose={() => dialog.current?.close()} />
        )}
      </dialog>
    </>
  );
}

function UploadForm({
  code,
  kinds,
  userId,
  onClose,
}: {
  code: string;
  kinds: Kind[];
  userId: string;
  onClose: () => void;
}) {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>({ at: "idle" });
  const [error, setError] = useState<string | null>(null);
  const [duplicate, setDuplicate] = useState<{ title: string; subject_code: string } | null>(null);
  const [original, setOriginal] = useState<Candidate | null>(null);
  const [small, setSmall] = useState<Candidate | null>(null);
  const [useSmall, setUseSmall] = useState(false);
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<Kind>(kinds[0]);
  const [campus, setCampus] = useState("");
  const abort = useRef<AbortController | null>(null);

  const thisYear = new Date().getFullYear();
  const years = Array.from({ length: 12 }, (_, i) => thisYear - i);
  const busy = phase.at !== "idle" && phase.at !== "done";
  const chosen = useSmall && small ? small : original;

  // Default the campus to the uploader's own.
  useEffect(() => {
    createClient()
      .from("profiles")
      .select("campus")
      .eq("id", userId)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.campus) setCampus((c) => c || data.campus);
      });
  }, [userId]);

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

  async function submit(form: FormData) {
    if (!chosen) return setError("Pick a PDF first.");
    setError(null);
    setDuplicate(null);

    const fileFields = { code, kind, sha256: chosen.sha256, size: chosen.size };
    const sign = await post("/api/uploads/sign", fileFields);
    if (sign.status === 409 && sign.body.duplicate) return setDuplicate(sign.body.duplicate);
    if (!sign.ok) return setError(sign.body.error ?? "Couldn't start the upload.");

    setPhase({ at: "uploading", pct: 0 });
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
      campus: form.get("campus"),
      exam: form.get("exam"),
      year: form.get("year"),
    });
    if (!done.ok) {
      setPhase({ at: "idle" });
      return setError(done.body.error ?? "Couldn't save the upload.");
    }
    setPhase({ at: "done" });
    router.refresh();
  }

  if (phase.at === "done") {
    return (
      <div className="grid justify-items-center gap-4 p-8 text-center">
        <span className="grid size-12 place-items-center rounded-full bg-jade text-ink">
          <Check size={24} aria-hidden />
        </span>
        <div>
          <p id="upload-title" className="font-mono text-heading font-bold">Shared. Thank you!</p>
          <p className="mt-2 text-small text-ink-soft">Students on every campus can open it now.</p>
        </div>
        <button type="button" onClick={onClose} className={primary}>
          Done
        </button>
      </div>
    );
  }

  return (
    <form action={submit} className="grid gap-5 p-5 sm:p-7">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id="upload-title" className="font-mono text-heading font-bold">
            Share {kinds.includes("pyq") ? "a question paper" : "your notes"}
          </h2>
          <p className="mt-1 font-mono text-small text-marigold">{code}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            abort.current?.abort();
            onClose();
          }}
          aria-label="Close"
          className="grid size-9 place-items-center rounded-lg text-ink-soft hover:bg-ink hover:text-paper"
        >
          <X size={18} aria-hidden />
        </button>
      </div>

      <label className="grid cursor-pointer gap-2 rounded-xl border border-dashed border-line p-5 text-center transition hover:border-paper/30 has-focus-visible:border-marigold">
        <input
          type="file"
          accept="application/pdf,.pdf"
          disabled={busy}
          onChange={(e) => pick(e.target.files?.[0])}
          className="sr-only"
        />
        <FileUp size={22} aria-hidden className="mx-auto text-marigold" />
        <span className="text-small">
          {original ? "Pick a different PDF" : "Pick a PDF"}{" "}
          <span className="text-ink-soft">(up to 50 MB)</span>
        </span>
        {original && (
          <span className="font-mono text-small text-ink-soft">
            {formatBytes(original.size)}
            {original.pages ? ` · ${original.pages} pages` : ""}
          </span>
        )}
      </label>

      {phase.at === "reading" && <Status text="Reading the file…" />}

      {original && original.size > COMPRESS_OFFER_BYTES && !small && phase.at !== "compressing" && (
        <div className="grid gap-3 rounded-xl bg-ink p-4 text-small">
          <p>
            This is a big file. Shrinking it makes it quicker to open on mobile data. Best for scanned or handwritten
            notes; text in the smaller copy can&apos;t be selected.
          </p>
          <button type="button" onClick={shrink} className="inline-flex items-center gap-2 justify-self-start rounded-lg border border-line px-4 py-2 font-mono hover:border-paper/30">
            <Minimize2 size={15} aria-hidden /> Try shrinking it
          </button>
        </div>
      )}

      {phase.at === "compressing" && (
        <div className="grid gap-2">
          <Status text={`Shrinking page ${phase.done} of ${phase.total || "…"}`} />
          <Bar pct={phase.total ? (phase.done / phase.total) * 100 : 0} />
          <button type="button" onClick={() => abort.current?.abort()} className="justify-self-start text-small text-ink-soft underline underline-offset-4 hover:text-paper">
            Stop
          </button>
        </div>
      )}

      {original && small && (
        <fieldset className="grid gap-2">
          <legend className="mb-2 text-small text-ink-soft">Which copy?</legend>
          {[
            { v: false, label: "As it is", c: original },
            { v: true, label: "Shrunk", c: small },
          ].map(({ v, label, c }) => (
            <label key={label} className="cursor-pointer">
              <input type="radio" name="version" checked={useSmall === v} onChange={() => setUseSmall(v)} className="peer sr-only" />
              <span className="flex justify-between gap-3 rounded-lg border border-line px-4 py-3 text-small transition peer-checked:border-marigold peer-focus-visible:outline-2 peer-focus-visible:outline-marigold">
                <span>{label}</span>
                <span className="font-mono text-ink-soft">{formatBytes(c.size)}</span>
              </span>
            </label>
          ))}
          {small.size >= original.size * 0.85 && (
            <p className="text-small text-ink-soft">Shrinking didn&apos;t save much, so keeping it as it is makes sense.</p>
          )}
        </fieldset>
      )}

      {kinds.length > 1 && (
        <fieldset>
          <legend className="mb-2 text-small text-ink-soft">What is it?</legend>
          <div className="flex flex-wrap gap-2">
            {kinds.map((k) => (
              <label key={k} className="cursor-pointer">
                <input type="radio" name="kind" value={k} checked={kind === k} onChange={() => setKind(k)} className="peer sr-only" />
                <span className={pill}>{KINDS[k]}</span>
              </label>
            ))}
          </div>
          {kind === "guide" && (
            <p className="mt-2 text-small text-ink-soft">A senior&apos;s guide: best teachers, what to study first, tips.</p>
          )}
        </fieldset>
      )}

      <label className="grid gap-2 text-small text-ink-soft">
        Title
        <input
          name="title"
          required
          minLength={3}
          maxLength={120}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={kind === "pyq" ? "e.g. End-sem 2025" : "e.g. Module 3 handwritten notes"}
          className={field}
        />
      </label>

      <fieldset>
        <legend className="mb-2 text-small text-ink-soft">Campus</legend>
        <div className="flex flex-wrap gap-2">
          {CAMPUSES.map((c) => (
            <label key={c.id} className="cursor-pointer">
              <input type="radio" name="campus" value={c.id} required checked={campus === c.id} onChange={() => setCampus(c.id)} className="peer sr-only" />
              <span className={pill}>{c.label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        {kind === "pyq" && (
          <label className="grid gap-2 text-small text-ink-soft">
            Exam
            <select name="exam" required defaultValue="" className={field}>
              <option value="" disabled>
                Pick one
              </option>
              {Object.entries(EXAMS).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="grid gap-2 text-small text-ink-soft">
          <span>
            Year {kind !== "pyq" && <span className="text-ink-soft/70">(optional)</span>}
          </span>
          <select name="year" required={kind === "pyq"} defaultValue="" className={field}>
            <option value="">{kind === "pyq" ? "Pick one" : "Not sure"}</option>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </label>
      </div>

      {phase.at === "uploading" && (
        <div className="grid gap-2">
          <Status text={`Uploading… ${Math.round(phase.pct)}%`} />
          <Bar pct={phase.pct} />
        </div>
      )}
      {phase.at === "saving" && <Status text="Checking the upload…" />}

      {duplicate && (
        <p role="status" className="rounded-lg bg-ink p-4 text-small">
          This exact file is already shared as <span className="font-semibold">“{duplicate.title}”</span>
          {duplicate.subject_code !== code ? ` under ${duplicate.subject_code}` : ""}. No need to upload it again.
        </p>
      )}
      {error && (
        <p role="alert" className="text-small text-marigold">
          {error}
        </p>
      )}

      <p className="text-small text-ink-soft">
        Share only your own work or papers handed out in exams. Your file is public to everyone.
      </p>

      <button type="submit" disabled={busy || !chosen} className={primary}>
        {busy && phase.at !== "compressing" ? <LoaderCircle size={16} aria-hidden className="animate-spin" /> : <FileUp size={16} aria-hidden />}
        Share {chosen ? formatBytes(chosen.size) : ""}
      </button>
    </form>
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
