import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { categories, type Accent, type Feature } from "./data";

const accentText: Record<Accent, string> = { marigold: "text-marigold", jade: "text-jade" };
const accentBg: Record<Accent, string> = { marigold: "bg-marigold", jade: "bg-jade" };

// Library due-date card stamp, shown until a feature ships.
function SoonStamp() {
  return (
    <span className="inline-block -rotate-2 rounded-full border border-ink-soft/50 px-2.5 py-0.5 font-mono text-[0.7rem] tracking-[0.12em] text-ink-soft uppercase">
      Coming soon
    </span>
  );
}

function span(f: Feature) {
  // Mobile: 1 column. sm: 2 columns. lg: 4 columns (the bento).
  if (f.lead) return "sm:col-span-2 lg:row-span-2";
  if (f.full) return "sm:col-span-2 lg:col-span-4";
  if (f.wide) return "sm:col-span-2";
  return "";
}

function Card({ f, accent }: { f: Feature; accent: Accent }) {
  const Icon = f.icon;
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <span className={`grid size-10 shrink-0 place-items-center rounded-[10px] bg-ink ${accentText[accent]}`}>
          <Icon size={f.lead ? 22 : 18} aria-hidden />
        </span>
        {f.href ? (
          <ArrowUpRight size={18} aria-hidden className="text-ink-soft transition group-hover:text-paper" />
        ) : (
          !f.live && <SoonStamp />
        )}
      </div>
      <div>
        <h3 className={`mb-1.5 font-semibold ${f.lead ? "font-mono text-heading" : "text-body"}`}>{f.name}</h3>
        <p className={`text-ink-soft ${f.lead ? "max-w-[36ch] text-body" : "text-small"}`}>{f.desc}</p>
      </div>
    </>
  );

  const base = `group flex flex-col gap-4 rounded-2xl border border-line bg-ink-2 p-6 transition-colors ${span(f)} ${
    f.lead ? "justify-between lg:p-8" : ""
  }`;

  // Cards are the site's navigation: once a feature has a page, the whole card links to it.
  if (f.href) {
    return (
      <Link href={f.href} className={`${base} hover:-translate-y-0.5 hover:border-paper/30 hover:bg-ink-2/70`}>
        {body}
      </Link>
    );
  }
  return <article className={base}>{body}</article>;
}

export function FeatureBento() {
  return (
    <section
      id="features"
      className="mx-auto flex max-w-[1180px] scroll-mt-20 flex-col gap-[clamp(3.5rem,7vw,5.5rem)] px-[clamp(1.25rem,5vw,3rem)] py-[clamp(3.5rem,8vw,6rem)]"
    >
      {categories.map((cat) => (
        <div key={cat.id} id={cat.id} className="scroll-mt-24">
          <header className="mb-6">
            <p className="mb-1.5 flex items-center gap-2 font-mono text-small tracking-widest uppercase">
              <span className={`size-2 rounded-[2px] ${accentBg[cat.accent]}`} aria-hidden />
              {cat.label}
            </p>
            <h2 className="font-mono text-heading font-semibold">{cat.tagline}</h2>
          </header>

          <div className="grid grid-flow-dense gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {cat.features.map((f) => (
              <Card key={f.name} f={f} accent={cat.accent} />
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}
