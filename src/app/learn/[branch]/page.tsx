import { ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { REPO_URL } from "@/components/landing/data";
import { cardBase, cardLink, Crumbs, PageHead, Skeleton } from "@/components/learn/Shell";
import { branches, getBranch, semesterCredits, SEMESTER_COUNT } from "@/lib/curriculum";

export function generateStaticParams() {
  return branches.map((b) => ({ branch: b.id }));
}

export async function generateMetadata({ params }: PageProps<"/learn/[branch]">): Promise<Metadata> {
  const branch = getBranch((await params).branch);
  return { title: branch ? `${branch.short} semesters · Paropkar` : "Not found · Paropkar" };
}

export default function BranchPage({ params }: PageProps<"/learn/[branch]">) {
  return (
    <Suspense fallback={<Skeleton />}>
      <Semesters params={params} />
    </Suspense>
  );
}

async function Semesters({ params }: { params: PageProps<"/learn/[branch]">["params"] }) {
  const branch = getBranch((await params).branch);
  if (!branch) notFound();

  const sems = Array.from({ length: SEMESTER_COUNT }, (_, i) => i + 1);

  return (
    <>
      <Crumbs
        items={[
          { href: "/learn", label: "Branches" },
          { href: `/learn/${branch.id}`, label: branch.short },
        ]}
      />
      <PageHead title={branch.short}>{branch.name}. Pick a semester.</PageHead>

      {/* Two semesters per year: 2 columns on phones, 4 on desktop. */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {sems.map((n) => {
          const sem = branch.semesters.find((s) => s.n === n);
          const year = Math.ceil(n / 2);
          const head = (
            <div className="flex items-start justify-between">
              <span className="font-mono text-small tracking-widest text-ink-soft uppercase">Year {year}</span>
              {sem && (
                <ArrowUpRight size={18} aria-hidden className="text-ink-soft transition group-hover:text-paper" />
              )}
            </div>
          );
          const title = (
            <p className="font-mono text-heading font-bold">
              Sem <span className={sem ? "text-marigold" : ""}>{n}</span>
            </p>
          );

          if (!sem) {
            return (
              <div key={n} className={`${cardBase} min-h-40 justify-between opacity-55`}>
                {head}
                <div>
                  {title}
                  <p className="mt-1 text-small text-ink-soft">Coming soon</p>
                </div>
              </div>
            );
          }

          const subjects = sem.slots.filter((s) => s.kind !== "other").length;
          return (
            <Link
              key={n}
              href={`/learn/${branch.id}/${n}`}
              className={`${cardBase} ${cardLink} min-h-40 justify-between`}
            >
              {head}
              <div>
                {title}
                <p className="mt-1 text-small text-ink-soft">
                  {subjects ? `${subjects} subjects` : "Project & viva"} · {semesterCredits(sem)} credits
                </p>
              </div>
            </Link>
          );
        })}
      </div>

      {branch.semesters.length < SEMESTER_COUNT && (
        <p className="mt-8 max-w-[60ch] text-small text-ink-soft">
          First year is common to every branch. For semesters 3–8 we need the {branch.short} curriculum book.{" "}
          <a
            href={`${REPO_URL}/issues/new?title=${encodeURIComponent(`${branch.short} curriculum book`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-paper underline underline-offset-4 hover:text-marigold"
          >
            Send it to us
          </a>
          .
        </p>
      )}
    </>
  );
}
