import { ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { REPO_URL } from "@/components/landing/data";
import { cardBase, cardLink, PageHead } from "@/components/learn/Shell";
import { branches, SEMESTER_COUNT } from "@/lib/curriculum";

export const metadata: Metadata = {
  title: "Pick your branch · Paropkar",
  description: "Syllabus, notes and PYQs for every semester, by branch.",
};

export default function LearnPage() {
  return (
    <>
      <PageHead title="Which branch are you in?">
        Pick your branch to see each semester&apos;s subjects: the syllabus for just that subject, plus notes and old
        papers shared by students.
      </PageHead>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {branches.map((b) => {
          const ready = b.semesters.length;
          return (
            <Link key={b.id} href={`/learn/${b.id}`} className={`${cardBase} ${cardLink} min-h-44 justify-between`}>
              <div className="flex items-start justify-between">
                <span className="font-mono text-heading font-bold text-marigold">{b.short}</span>
                <ArrowUpRight size={18} aria-hidden className="text-ink-soft transition group-hover:text-paper" />
              </div>
              <div>
                <p className="font-semibold">{b.name}</p>
                <p className="mt-1 text-small text-ink-soft">
                  {ready === SEMESTER_COUNT ? "All 8 semesters" : "First year ready · more coming"}
                </p>
              </div>
            </Link>
          );
        })}
      </div>

      <p className="mt-8 text-small text-ink-soft">
        Branch not listed?{" "}
        <a
          href={`${REPO_URL}/issues/new?title=Add+my+branch`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-paper underline underline-offset-4 hover:text-marigold"
        >
          Ask for it
        </a>{" "}
        and send your curriculum book. Branches get added as students ask.
      </p>
    </>
  );
}
