"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  { slug: "", label: "Syllabus" },
  { slug: "notes", label: "Notes" },
  { slug: "pyqs", label: "PYQs" },
  { slug: "guide", label: "Guide" },
];

/** The line under the title. Credits and prerequisites only matter on Syllabus. */
export function SubjectLine({ base, code, detail }: { base: string; code: string; detail: string }) {
  return <p className="text-ink-soft">{usePathname() === base ? code + detail : code}</p>;
}

export function SubjectTabs({ base }: { base: string }) {
  const path = usePathname();
  return (
    <div className="sticky top-[69px] z-40 -mx-[clamp(1.25rem,5vw,3rem)] mb-6 bg-ink/90 px-[clamp(1.25rem,5vw,3rem)] backdrop-blur-md sm:mb-8">
      <nav aria-label="Subject sections" className="flex overflow-x-auto overflow-y-hidden border-b border-line">
        {tabs.map((t) => {
          const href = t.slug ? `${base}/${t.slug}` : base;
          const active = path === href;
          return (
            <Link
              key={t.label}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-12 items-center border-b-2 px-4 py-3 font-mono text-small font-semibold whitespace-nowrap transition-colors ${
                active ? "border-marigold text-paper" : "border-transparent text-ink-soft hover:text-paper"
              }`}
            >
              {t.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
