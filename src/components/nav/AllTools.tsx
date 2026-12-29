"use client";

import { BookOpen, FileText, LayoutGrid, Search, X, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { SearchEntry } from "@/app/search-index/route";
import { toolGroups, type Feature } from "@/components/landing/data";
import { secondary } from "@/components/ui/styles";

const OPEN = "paropkar:all-tools";

type Result = { href: string; icon: LucideIcon; title: string; sub: string };

/** The All tools button in the nav, and the panel it opens. */
export function AllTools({ branch }: { branch?: string }) {
  const [open, setOpen] = useState(false);

  // Other buttons ("See all tools" on the not-found page) open the same panel.
  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(OPEN, show);
    return () => window.removeEventListener(OPEN, show);
  }, []);

  return (
    <>
      <button
        type="button"
        aria-label="All tools"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className="inline-flex size-11 items-center justify-center gap-2 rounded-lg transition hover:bg-ink-2 sm:w-auto sm:border sm:border-line sm:pr-4 sm:pl-3 sm:hover:border-paper/40 sm:hover:bg-transparent"
      >
        <LayoutGrid aria-hidden className="size-[22px] sm:size-[18px]" />
        <span className="hidden font-mono text-small font-semibold sm:inline">All tools</span>
      </button>
      {open && <Panel branch={branch} onClose={() => setOpen(false)} />}
    </>
  );
}

export function AllToolsButton() {
  return (
    <button type="button" onClick={() => window.dispatchEvent(new Event(OPEN))} className={secondary}>
      See all tools <LayoutGrid size={16} aria-hidden />
    </button>
  );
}

function Panel({ branch, onClose }: { branch?: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const [q, setQ] = useState("");
  const [at, setAt] = useState(0);
  const [index, setIndex] = useState<SearchEntry[]>([]);

  useEffect(() => {
    const d = dialog.current;
    if (d && !d.open) {
      d.showModal();
      // On phones, don't let the keyboard cover the tools before it's wanted.
      if (window.matchMedia("(pointer: coarse)").matches) d.focus();
    }
    let live = true;
    fetch("/search-index")
      .then((r) => (r.ok ? r.json() : []))
      .then((data: SearchEntry[]) => live && setIndex(data))
      .catch(() => {}); // Tools can still be searched without the subjects.
    return () => {
      live = false;
      d?.close();
    };
  }, []);

  const results = q.trim() ? search(q, index, branch) : null;

  function onKeyDown(e: React.KeyboardEvent) {
    if (!results?.length) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setAt((i) => (i + (e.key === "ArrowDown" ? 1 : -1) + results.length) % results.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      onClose();
      router.push(results[at].href);
    }
  }

  return (
    <dialog
      ref={dialog}
      tabIndex={-1}
      aria-label="All tools"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onPointerDown={(e) => e.target === e.currentTarget && onClose()}
      className="m-0 h-dvh max-h-none w-full max-w-none bg-ink p-0 text-paper outline-none backdrop:bg-ink/80 sm:mx-auto sm:mt-[88px] sm:h-fit sm:max-h-[calc(100dvh-112px)] sm:w-[min(1084px,calc(100vw-4rem))] sm:rounded-2xl sm:border sm:border-paper/30 sm:shadow-[0_16px_40px_rgb(0_0_0/0.45)]"
    >
      <div className="grid gap-8 p-5 pt-3 sm:p-8 sm:pb-10">
        <div className="flex items-center gap-2 sm:gap-4">
          <label className="flex min-h-13 min-w-0 flex-1 items-center gap-3 rounded-xl border border-paper/30 px-4 focus-within:border-marigold">
            <Search size={20} aria-hidden className="shrink-0 text-ink-soft" />
            <input
              type="text"
              role="combobox"
              aria-label="Search a tool, subject or course code"
              aria-expanded={Boolean(results?.length)}
              aria-controls="tool-results"
              aria-activedescendant={results?.length ? `tool-result-${at}` : undefined}
              autoComplete="off"
              enterKeyHint="go"
              placeholder="Search a tool, subject or course code"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setAt(0);
              }}
              onKeyDown={onKeyDown}
              className="w-full min-w-0 bg-transparent text-ellipsis outline-none placeholder:text-ink-soft"
            />
          </label>
          <button type="button" onClick={onClose} aria-label="Close" className="grid size-11 shrink-0 place-items-center rounded-lg hover:bg-ink-2">
            <X size={24} aria-hidden />
          </button>
        </div>

        {!results &&
          toolGroups.map((g) => (
            <section key={g.id} aria-label={g.label} className="grid gap-3">
              <p className="flex items-center gap-2 font-mono text-small font-semibold tracking-widest uppercase">
                <span aria-hidden className={`size-2 rounded-[2px] ${g.accent === "jade" ? "bg-jade" : "bg-marigold"}`} />
                {g.label}
              </p>
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                {g.features.map((f) => (
                  <li key={f.name}>
                    <Tile f={f} jade={g.accent === "jade"} onOpen={onClose} />
                  </li>
                ))}
              </ul>
            </section>
          ))}

        {results && (
          <ul id="tool-results" role="listbox" aria-label="Results" className="-mt-3 grid">
            {results.map((r, i) => (
              <li key={r.href + r.title} id={`tool-result-${i}`} role="option" aria-selected={i === at}>
                <Link
                  href={r.href}
                  tabIndex={-1}
                  onClick={onClose}
                  onPointerMove={() => setAt(i)}
                  className={`flex min-h-16 items-center gap-4 rounded-xl px-4 py-2.5 ${i === at ? "bg-ink-2" : ""}`}
                >
                  <r.icon size={20} aria-hidden className="shrink-0 text-marigold" />
                  <span className="min-w-0 flex-1">
                    <span className="block leading-[1.4] font-medium">{r.title}</span>
                    <span className="block text-small text-ink-soft">{r.sub}</span>
                  </span>
                  {i === at && <span className="hidden text-small text-ink-soft sm:inline">Enter to open</span>}
                </Link>
              </li>
            ))}
          </ul>
        )}
        {results?.length === 0 && (
          <p role="status" className="-mt-3 text-ink-soft">
            Nothing matches “{q.trim()}”. Try a course code, like EC24351.
          </p>
        )}
      </div>
    </dialog>
  );
}

function Tile({ f, jade, onOpen }: { f: Feature; jade: boolean; onOpen: () => void }) {
  const body = (
    <>
      <span className={`grid size-10 place-items-center rounded-[10px] bg-ink ${jade ? "text-jade" : "text-marigold"}`}>
        <f.icon size={18} aria-hidden />
      </span>
      <span className="text-small font-semibold">
        {f.name}
        {!f.href && <span className="block font-normal text-ink-soft">Coming soon</span>}
      </span>
    </>
  );
  const base = "flex h-full min-h-31 flex-col justify-between gap-3 rounded-2xl border border-line bg-ink-2 p-4";
  return f.href ? (
    <Link href={f.href} onClick={onOpen} className={`${base} transition hover:border-paper/30`}>
      {body}
    </Link>
  ) : (
    <div className={base}>{body}</div>
  );
}

function search(q: string, index: SearchEntry[], branch?: string): Result[] {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const has = (text: string) => words.every((w) => text.toLowerCase().includes(w));

  const tools = toolGroups
    .flatMap((g) => g.features)
    .flatMap((f) => (f.href && has(f.name) ? [{ href: f.href, icon: f.icon, title: f.name, sub: "Tool" }] : []));

  const start = q.trim().toLowerCase();
  const subjects = index
    .filter((s) => has(`${s.code} ${s.title}`))
    .sort((a, b) => Number(b.title.toLowerCase().startsWith(start)) - Number(a.title.toLowerCase().startsWith(start)))
    .slice(0, 6)
    .map((s) => {
      // The student's own branch if it teaches this subject, else the first that does.
      const [b, sem] = s.at.find(([id]) => id === branch) ?? s.at[0];
      return { ...s, sem, href: `/learn/${b}/${sem}/${s.code}` };
    });

  return [
    ...tools,
    ...subjects.map((s) => ({ href: s.href, icon: BookOpen, title: s.title, sub: `${s.code}, Semester ${s.sem}` })),
    ...subjects.slice(0, 2).map((s) => ({
      href: `${s.href}/pyqs`,
      icon: FileText,
      title: `${s.title}, question papers`,
      sub: s.code,
    })),
  ];
}
