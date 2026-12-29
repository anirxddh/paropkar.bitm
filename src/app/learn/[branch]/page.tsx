import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { REPO_URL } from "@/components/landing/data";
import { SemesterCard } from "@/components/learn/SemesterCard";
import { PageHead, Skeleton } from "@/components/learn/Shell";
import { pillLink } from "@/components/ui/styles";
import { branches, getBranch, SEMESTER_COUNT } from "@/lib/curriculum";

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

const partial = branches.filter((b) => b.semesters.length < SEMESTER_COUNT).map((b) => b.short);
const partialNames = new Intl.ListFormat("en-GB").format(partial);

async function Semesters({ params }: { params: PageProps<"/learn/[branch]">["params"] }) {
  const branch = getBranch((await params).branch);
  if (!branch) notFound();

  return (
    <>
      <PageHead title="All semesters">{branch.name}</PageHead>

      <nav aria-label="Branches" className="mb-6 flex flex-wrap gap-2 sm:mb-8">
        {branches.map((b) => (
          <Link key={b.id} href={`/learn/${b.id}`} aria-current={b.id === branch.id ? "page" : undefined} className={pillLink}>
            {b.short}
          </Link>
        ))}
      </nav>

      {/* Two semesters per year: 2 columns on phones, 4 on desktop. */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: SEMESTER_COUNT }, (_, i) => {
          const sem = branch.semesters.find((s) => s.n === i + 1);
          const subjects = sem?.slots.filter((s) => s.kind !== "other").length;
          return (
            <SemesterCard
              key={i}
              branch={branch.id}
              n={i + 1}
              detail={sem ? (subjects ? `${subjects} subjects` : "Project and viva") : null}
            />
          );
        })}
      </div>

      {partial.length > 0 && (
        <p className="mt-8 text-small text-ink-soft">
          {partialNames} {partial.length > 1 ? "have" : "has"} first year only for now. Have the curriculum book?{" "}
          <a
            href={`${REPO_URL}/issues/new?title=${encodeURIComponent("Curriculum book")}`}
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
