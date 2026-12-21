import { ChevronRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

export const container = "mx-auto w-full max-w-[1180px] px-[clamp(1.25rem,5vw,3rem)]";

export type Crumb = { href: string; label: string };

export function Crumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-6">
      <ol className="flex flex-wrap items-center gap-1 font-mono text-small text-ink-soft">
        {items.map((c, i) => (
          <li key={c.href} className="flex items-center gap-1">
            {i > 0 && <ChevronRight size={14} aria-hidden className="opacity-60" />}
            {i === items.length - 1 ? (
              <span aria-current="page" className="text-paper">
                {c.label}
              </span>
            ) : (
              <Link href={c.href} className="underline-offset-4 hover:text-paper hover:underline">
                {c.label}
              </Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function PageHead({ title, children }: { title: ReactNode; children?: ReactNode }) {
  return (
    <header className="mb-10">
      <h1 className="font-mono text-big font-bold tracking-tight">{title}</h1>
      {children && <div className="mt-3 max-w-[60ch] text-ink-soft">{children}</div>}
    </header>
  );
}

export const cardBase =
  "group flex flex-col gap-3 rounded-2xl border border-line bg-ink-2 p-5 transition sm:p-6";
export const cardLink = "hover:-translate-y-0.5 hover:border-paper/30";

/** Placeholder shown for a moment during client navigation, shaped like the page. */
export function Skeleton({ cards = 8 }: { cards?: number }) {
  return (
    <div aria-hidden className="animate-pulse">
      <div className="mb-6 h-4 w-48 rounded bg-ink-2" />
      <div className="mb-10 h-14 w-2/3 max-w-md rounded-lg bg-ink-2" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: cards }, (_, i) => (
          <div key={i} className="h-40 rounded-2xl border border-line bg-ink-2" />
        ))}
      </div>
    </div>
  );
}
