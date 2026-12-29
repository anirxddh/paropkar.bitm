import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

/** Fills a tool's page when there's nothing to show yet: what it's for, and one button. */
export function EmptyState({ icon: Icon, title, text, children }: { icon: LucideIcon; title: string; text: string; children: ReactNode }) {
  return (
    <section className="grid justify-items-center gap-6 rounded-2xl border border-dashed border-paper/30 px-6 py-10 text-center sm:py-16">
      <span className="grid size-12 place-items-center rounded-xl bg-ink-2 text-jade">
        <Icon size={22} aria-hidden />
      </span>
      <div className="grid max-w-[520px] gap-2">
        <h2 className="leading-[1.4] font-semibold">{title}</h2>
        <p className="text-small text-ink-soft">{text}</p>
      </div>
      {children}
    </section>
  );
}
