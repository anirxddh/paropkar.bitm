import { Suspense } from "react";
import { Crumbs } from "@/components/learn/Shell";
import { SubjectTabs } from "@/components/learn/SubjectTabs";
import { resolveSubject, subjectParams } from "@/lib/subject";

export function generateStaticParams() {
  return subjectParams();
}

type Params = LayoutProps<"/learn/[branch]/[sem]/[code]">["params"];

export default function SubjectLayout({ params, children }: LayoutProps<"/learn/[branch]/[sem]/[code]">) {
  return (
    <>
      <Suspense fallback={<HeadSkeleton />}>
        <SubjectHead params={params} />
      </Suspense>
      {children}
    </>
  );
}

function HeadSkeleton() {
  return (
    <div aria-hidden className="mb-8 animate-pulse">
      <div className="mb-6 h-4 w-64 rounded bg-ink-2" />
      <div className="mb-2 h-4 w-20 rounded bg-ink-2" />
      <div className="mb-12 h-14 w-3/4 max-w-xl rounded-lg bg-ink-2" />
      <div className="h-11 border-b border-line" />
    </div>
  );
}

async function SubjectHead({ params }: { params: Params }) {
  const { branch, sem, code, title, course, base } = resolveSubject(await params);
  const c = course?.credits;

  return (
    <>
      <Crumbs
        items={[
          { href: "/learn", label: "Branches" },
          { href: `/learn/${branch.id}`, label: branch.short },
          { href: `/learn/${branch.id}/${sem.n}`, label: `Sem ${sem.n}` },
          { href: base, label: code },
        ]}
      />
      <header className="mb-8">
        <p className="mb-2 font-mono text-small text-marigold">{code}</p>
        <h1 className="font-mono text-big font-bold tracking-tight">{title}</h1>
        {course && (
          <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-2 text-small">
            {c && (
              <div className="flex gap-2">
                <dt className="text-ink-soft">L–T–P</dt>
                <dd className="font-mono">
                  {c.L}–{c.T}–{c.P}
                </dd>
              </div>
            )}
            {course.prerequisites && (
              <div className="flex gap-2">
                <dt className="text-ink-soft">Needs</dt>
                <dd>{course.prerequisites}</dd>
              </div>
            )}
          </dl>
        )}
      </header>
      <SubjectTabs base={base} />
    </>
  );
}
