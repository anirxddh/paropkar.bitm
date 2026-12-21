import { ArrowUpRight } from "lucide-react";
import { GlowReveal } from "./GlowReveal";
import { campuses, categories, REPO_URL } from "./data";

const columns = [
  {
    title: "Explore",
    links: categories.map((c) => ({ href: `#${c.id}`, label: c.label })),
  },
  {
    title: "Project",
    links: [
      { href: REPO_URL, label: "GitHub", external: true },
      { href: `${REPO_URL}#readme`, label: "Contribute", external: true },
      { href: `${REPO_URL}/issues/new`, label: "Report a bug", external: true },
      { href: "#top", label: "Privacy" }, // privacy page comes with sign-in (Phase 0)
    ],
  },
];

export function Footer() {
  return (
    <footer>
      <GlowReveal>
        <div className="mx-auto flex max-w-[1440px] flex-col gap-12 px-[clamp(1.25rem,5vw,4rem)] pt-16 pb-20 sm:gap-16">
          <div className="grid gap-10 md:grid-cols-[1.6fr_1fr_1fr] md:gap-16">
            <div>
              <p className="max-w-[30ch] font-mono text-heading font-semibold">
                Doing good for someone who can&apos;t pay you back.
              </p>
              <p className="mt-4 font-mono text-small tracking-[0.12em] text-ink-soft uppercase">
                {campuses.join(" · ")}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-8 md:col-span-2">
              {columns.map((col) => (
                <nav key={col.title} aria-label={col.title}>
                  <p className="mb-3 font-mono text-small tracking-[0.12em] text-marigold uppercase">{col.title}</p>
                  <ul className="flex flex-col gap-3">
                    {col.links.map((l) => (
                      <li key={l.label}>
                        <a
                          href={l.href}
                          {...("external" in l && l.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                          className="group inline-flex items-center gap-1 text-body text-paper/80 transition-colors hover:text-paper"
                        >
                          {l.label}
                          {"external" in l && l.external && (
                            <ArrowUpRight size={15} aria-hidden className="opacity-50 transition group-hover:opacity-100" />
                          )}
                        </a>
                      </li>
                    ))}
                  </ul>
                </nav>
              ))}
            </div>
          </div>

          {/* Oversized wordmark: the page signs off with the name. */}
          <div className="flex flex-wrap items-end gap-x-6 gap-y-2 border-b border-line pb-[clamp(1.25rem,3vw,2.5rem)]">
            <span className="font-mono text-[clamp(3rem,13vw,13rem)] leading-[0.9] font-bold tracking-normal">
              Paropkar
            </span>
            <span className="pb-[0.5em] text-[clamp(1rem,2.6vw,2.5rem)] text-ink-soft" lang="hi">
              परोपकार
            </span>
          </div>

          <div className="flex flex-col gap-2 text-small text-ink-soft sm:flex-row sm:justify-between">
            <p>An independent, student-run project. Not officially affiliated with BIT Mesra.</p>
            <p>Open source · MIT licence</p>
          </div>
        </div>
      </GlowReveal>
    </footer>
  );
}
