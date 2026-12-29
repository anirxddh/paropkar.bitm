import { ChevronDown, Flag } from "lucide-react";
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
      <h3 className="mb-3 text-small text-ink-soft">{title}</h3>
      <ol className="grid gap-2 text-small">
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
    <div className="grid gap-10 lg:grid-cols-[minmax(0,700px)_minmax(0,320px)] lg:gap-16">
      <div>
        {course.modules.length > 0 ? (
          <>
            <div className="mb-4 flex items-baseline justify-between gap-4">
              <h2 className="font-semibold">
                {course.modules.length} {course.modules.length === 1 ? "module" : "modules"}
              </h2>
              {totalHours > 0 && <p className="text-small text-ink-soft">{totalHours} lecture hours</p>}
            </div>
            <div className="grid gap-2">
              {course.modules.map((m, i) => (
                <details
                  key={m.n}
                  open={i === 0}
                  className="group rounded-xl border border-line bg-ink-2 open:border-paper/30"
                >
                  <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 rounded-xl px-5 py-3 [&::-webkit-details-marker]:hidden">
                    <span className="w-9 shrink-0 font-mono text-small font-semibold text-marigold">{ROMAN[m.n - 1] ?? m.n}</span>
                    <span className="flex-1 font-medium">{m.title || `Module ${ROMAN[m.n - 1] ?? m.n}`}</span>
                    {m.hours && <span className="shrink-0 text-small text-ink-soft">{m.hours} h</span>}
                    <ChevronDown
                      size={18}
                      aria-hidden
                      className="shrink-0 text-ink-soft transition group-open:rotate-180"
                    />
                  </summary>
                  <p className="px-5 pb-5 text-small text-ink-soft">
                    {m.topics}
                  </p>
                </details>
              ))}
            </div>
          </>
        ) : (
          <>
            <h2 className="mb-4 font-semibold">Experiments</h2>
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
            <h2 className="mb-4 font-semibold">By the end you can</h2>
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
        <BookList title={course.textbooks.length === 1 ? "Textbook" : "Textbooks"} items={course.textbooks} />
        <BookList title={course.references.length === 1 ? "Reference book" : "Reference books"} items={course.references} />
        <div className="grid gap-2 text-small">
          <p className="text-ink-soft">From the curriculum book, page {course.sourcePage}. The same for all five campuses.</p>
          <a
            href={`${REPO_URL}/issues/new?title=${encodeURIComponent(`Syllabus error in ${code}`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-11 items-center gap-2 justify-self-start font-semibold hover:text-marigold"
          >
            <Flag size={16} aria-hidden className="text-ink-soft" /> Report a mistake
          </a>
        </div>
      </aside>
    </div>
  );
}
