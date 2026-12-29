import type { ReactNode } from "react";

export const container = "mx-auto w-full max-w-[1180px] px-[clamp(1.25rem,5vw,3rem)]";

export function PageHead({ title, children, action }: { title: ReactNode; children?: ReactNode; action?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4 sm:mb-8">
      <div className="grid gap-2">
        <h1 className="font-mono text-big font-bold tracking-tight">{title}</h1>
        {children && <p className="text-ink-soft">{children}</p>}
      </div>
      {action}
    </header>
  );
}

export const cardBase =
  "group flex flex-col justify-between gap-1 rounded-2xl border border-line bg-ink-2 p-5 text-left transition sm:gap-6 sm:p-6";
export const cardLink = "hover:-translate-y-0.5 hover:border-paper/30";

/** Placeholder shown for a moment during client navigation, shaped like the page. */
export function Skeleton({ cards = 8 }: { cards?: number }) {
  return (
    <div aria-hidden className="animate-pulse">
      <div className="mb-10 h-14 w-2/3 max-w-md rounded-lg bg-ink-2" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: cards }, (_, i) => (
          <div key={i} className="h-40 rounded-2xl border border-line bg-ink-2" />
        ))}
      </div>
    </div>
  );
}
