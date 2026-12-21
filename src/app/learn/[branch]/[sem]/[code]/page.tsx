import { ChevronDown } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { REPO_URL } from "@/components/landing/data";
import { resolveSubject } from "@/lib/subject";

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];

export async function generateMetadata({ params }: PageProps<"/learn/[branch]/[sem]/[code]">): Promise<Metadata> {
  const { code, title } = resolveSubject(await params);
  return { title: `${title} (${code}) syllabus · Paropkar` };
}

function BookList({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <div>
      <h3 className="mb-3 font-mono text-small tracking-widest text-ink-soft uppercase">{title}</h3>
      <ol className="grid list-decimal gap-2 pl-5 text-small marker:text-ink-soft">
        {items.map((b) => (
          <li key={b}>{b}</li>
        ))}
      </ol>
    </div>
  );
}

export default function SyllabusPage({ params }: PageProps<"/learn/[branch]/[sem]/[code]">) {
  return (
    <Suspense fallback={<BodySkeleton />}>
      <Syllabus params={params} />
    </Suspense>
  );
}

function BodySkeleton() {
  return <div aria-hidden className="h-72 animate-pulse rounded-2xl border border-line bg-ink-2" />;
}

async function Syllabus({ params }: { params: PageProps<"/learn/[branch]/[sem]/[code]">["params"] }) {
  const { code, course } = resolveSubject(await params);

  if (!course || (!course.modules.length && !course.experiments.length)) {
    return (
      <div className="rounded-2xl border border-dashed border-line p-8 text-ink-soft">
        <p className="text-paper">The curriculum book has no syllabus sheet for {code}.</p>
        <p className="mt-2 text-small">
          Have the official syllabus for it?{" "}
          <a
            href={`${REPO_URL}/issues/new?title=${encodeURIComponent(`Syllabus for ${code}`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-paper underline underline-offset-4 hover:text-marigold"
          >
            Share it with us
          </a>
          . Notes and PYQs still work for this subject.
        </p>
      </div>
    );
  }

  const totalHours = course.modules.reduce((s, m) => s + (m.hours ?? 0), 0);

  return (
    <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-16">
      <div>
        {course.modules.length > 0 ? (
          <>
            <div className="mb-4 flex items-baseline justify-between gap-4">
              <h2 className="font-mono text-heading font-semibold">Modules</h2>
              {totalHours > 0 && <p className="text-small text-ink-soft">{totalHours} lecture hours</p>}
            </div>
            <div className="grid gap-2">
              {course.modules.map((m, i) => (
                <details
                  key={m.n}
                  open={i === 0}
                  className="group rounded-xl border border-line bg-ink-2 open:border-paper/20"
                >
                  <summary className="flex cursor-pointer list-none items-start gap-4 p-4 sm:p-5 [&::-webkit-details-marker]:hidden">
                    <span className="mt-0.5 w-8 shrink-0 font-mono text-small text-marigold">{ROMAN[m.n - 1] ?? m.n}</span>
                    <span className="flex-1 font-semibold">{m.title || `Module ${ROMAN[m.n - 1] ?? m.n}`}</span>
                    {m.hours && <span className="shrink-0 text-small text-ink-soft">{m.hours} h</span>}
                    <ChevronDown
                      size={18}
                      aria-hidden
                      className="mt-0.5 shrink-0 text-ink-soft transition group-open:rotate-180"
                    />
                  </summary>
                  <p className="px-4 pb-5 pl-16 text-small leading-relaxed text-paper/85 sm:px-5 sm:pl-[4.25rem]">
                    {m.topics}
                  </p>
                </details>
              ))}
            </div>
          </>
        ) : (
          <>
            <h2 className="mb-4 font-mono text-heading font-semibold">Experiments</h2>
            <ol className="grid gap-2">
              {course.experiments.map((e, i) => (
                <li key={i} className="flex gap-4 rounded-xl border border-line bg-ink-2 p-4 text-small">
                  <span className="w-6 shrink-0 font-mono text-marigold">{i + 1}</span>
                  <span>{e}</span>
                </li>
              ))}
            </ol>
          </>
        )}

        {course.outcomes.length > 0 && (
          <div className="mt-12">
            <h2 className="mb-4 font-mono text-heading font-semibold">By the end you can</h2>
            <ul className="grid gap-2 text-small">
              {course.outcomes.map((o, i) => (
                <li key={i} className="flex gap-3">
                  <span className="font-mono text-jade">CO{i + 1}</span>
                  <span>{o}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <aside className="grid content-start gap-8">
        <BookList title="Textbooks" items={course.textbooks} />
        <BookList title="Reference books" items={course.references} />
        <p className="text-small text-ink-soft">
          Source: curriculum book, p. {course.sourcePage}. Parsed automatically, so{" "}
          <a
            href={`${REPO_URL}/issues/new?title=${encodeURIComponent(`Syllabus error in ${code}`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-paper underline underline-offset-4 hover:text-marigold"
          >
            report anything that looks off
          </a>
          .
        </p>
      </aside>
    </div>
  );
}
