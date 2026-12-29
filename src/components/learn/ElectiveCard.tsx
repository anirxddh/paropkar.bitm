"use client";

import { ArrowUpRight, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Sheet } from "@/components/ui/Sheet";
import { cardBase, cardLink } from "./Shell";

/** An elective: one card that opens the list of subjects to pick from. */
export function ElectiveCard({
  group,
  title,
  detail,
  options,
}: {
  group: string;
  title: string;
  detail: string;
  options: { code: string; title: string; href: string }[];
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)} className={`${cardBase} ${cardLink} cursor-pointer`}>
        <span className="flex w-full items-start justify-between gap-3">
          <span className="font-mono text-small font-semibold text-ink-soft">{group}</span>
          <ArrowUpRight size={16} aria-hidden className="shrink-0 text-ink-soft transition group-hover:text-paper" />
        </span>
        <span>
          <span className="block leading-[1.4] font-semibold">{title}</span>
          <span className="mt-1 block text-small text-ink-soft">{detail}</span>
        </span>
      </button>
      {open && (
        <Sheet title={title} sub="Open the one you picked." onClose={() => setOpen(false)}>
          <ul className="grid gap-2">
            {options.map((o) => (
              <li key={o.code}>
                <Link
                  href={o.href}
                  onClick={() => setOpen(false)}
                  className="flex min-h-14 items-center gap-3 rounded-xl border border-line bg-ink px-4 py-3 transition hover:border-paper/30"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block leading-[1.4] font-medium">{o.title}</span>
                    <span className="block text-small text-ink-soft">{o.code}</span>
                  </span>
                  <ChevronRight size={18} aria-hidden className="shrink-0 text-ink-soft" />
                </Link>
              </li>
            ))}
          </ul>
        </Sheet>
      )}
    </>
  );
}
