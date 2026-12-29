import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { SubjectLine, SubjectTabs } from "@/components/learn/SubjectTabs";
import { creditsLabel } from "@/lib/curriculum";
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
      <div className="mt-3 mb-5 h-4 w-24 rounded bg-ink-2" />
      <div className="mb-14 h-14 w-3/4 max-w-xl rounded-lg bg-ink-2" />
      <div className="h-11 border-b border-line" />
    </div>
  );
}

async function SubjectHead({ params }: { params: Params }) {
  const { branch, sem, code, title, course, credits, base } = resolveSubject(await params);
  const needs = course?.prerequisites?.replace(/\.$/, "");
  const detail =
    (credits === null ? "" : `, ${creditsLabel(credits).toLowerCase()}`) +
    (needs && !/^(nil|na|none)$/i.test(needs) ? `. Builds on ${needs}.` : "");

  return (
    <>
      <header className="mb-6 grid gap-2 sm:mb-8">
        <Link
          href={`/learn/${branch.id}/${sem.n}`}
          className="flex min-h-11 items-center gap-1 justify-self-start text-small font-semibold text-ink-soft hover:text-paper"
        >
          <ChevronLeft size={16} aria-hidden /> Semester {sem.n}
        </Link>
        <h1 className="font-mono text-big font-bold tracking-tight break-words">{title}</h1>
        <SubjectLine base={base} code={code} detail={detail} />
      </header>
      <SubjectTabs base={base} />
    </>
  );
}
