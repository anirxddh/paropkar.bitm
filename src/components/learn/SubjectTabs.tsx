"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  { slug: "", label: "Syllabus" },
  { slug: "notes", label: "Notes" },
  { slug: "pyqs", label: "PYQs" },
];

export function SubjectTabs({ base }: { base: string }) {
  const path = usePathname();
  return (
    <div className="sticky top-[73px] z-40 -mx-[clamp(1.25rem,5vw,3rem)] mb-8 border-b border-line bg-ink/90 px-[clamp(1.25rem,5vw,3rem)] backdrop-blur-md">
      <nav aria-label="Subject sections" className="flex gap-1 overflow-x-auto overflow-y-hidden">
        {tabs.map((t) => {
          const href = t.slug ? `${base}/${t.slug}` : base;
          const active = path === href;
          return (
            <Link
              key={t.label}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`-mb-px border-b-2 px-4 py-3 font-mono text-small font-semibold whitespace-nowrap transition-colors ${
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
