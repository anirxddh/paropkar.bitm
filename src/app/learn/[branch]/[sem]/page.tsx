import { ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import type { Slot, SlotKind } from "@/data/curriculum";
import { cardBase, cardLink, Crumbs, PageHead, Skeleton } from "@/components/learn/Shell";
import {
  branches,
  courseTitle,
  getBranch,
  getSemester,
  isValidSemester,
  semesterCredits,
  SEMESTER_COUNT,
} from "@/lib/curriculum";

export function generateStaticParams() {
  return branches.flatMap((b) =>
    Array.from({ length: SEMESTER_COUNT }, (_, i) => ({ branch: b.id, sem: String(i + 1) })),
  );
}

export async function generateMetadata({ params }: PageProps<"/learn/[branch]/[sem]">): Promise<Metadata> {
  const { branch: id, sem } = await params;
  const branch = getBranch(id);
  return { title: branch ? `${branch.short} · Semester ${sem} · Paropkar` : "Not found · Paropkar" };
}

const sections: { kind: SlotKind; label: string }[] = [
  { kind: "theory", label: "Theory" },
  { kind: "lab", label: "Labs" },
  { kind: "other", label: "Projects & activities" },
];

function credits(c: number) {
  return `${c} ${c === 1 ? "credit" : "credits"}`;
}

function SlotCard({ slot, base }: { slot: Slot; base: string }) {
  if ("code" in slot) {
    const body = (
      <>
        <div className="flex items-start justify-between gap-3">
          <span className="font-mono text-small text-ink-soft">{slot.code}</span>
          {slot.kind !== "other" && (
            <ArrowUpRight size={16} aria-hidden className="shrink-0 text-ink-soft transition group-hover:text-paper" />
          )}
        </div>
        <p className="font-semibold">{slot.title}</p>
        <p className="mt-auto text-small text-ink-soft">{credits(slot.credits)}</p>
      </>
    );
    // Projects, training and activity choices have no syllabus or papers.
    if (slot.kind === "other") return <div className={cardBase}>{body}</div>;
    return (
      <Link href={`${base}/${slot.code}`} className={`${cardBase} ${cardLink}`}>
        {body}
      </Link>
    );
  }

  return (
    <div className={`${cardBase} sm:col-span-2`}>
      <div className="flex items-start justify-between gap-3">
        <span className="font-mono text-small text-jade">{slot.group}</span>
        <span className="text-small text-ink-soft">{credits(slot.credits)}</span>
      </div>
      <p className="font-semibold">{slot.title}</p>
      {slot.note && <p className="text-small text-ink-soft">{slot.note}</p>}
      {slot.options.length > 0 && (
        <ul className="mt-1 grid gap-1.5">
          {slot.options.map((code) => (
            <li key={code}>
              <Link
                href={`${base}/${code}`}
                className="flex items-baseline gap-3 rounded-lg px-2 py-1.5 -mx-2 transition hover:bg-ink"
              >
                <span className="font-mono text-small text-ink-soft">{code}</span>
                <span className="text-small">{courseTitle(code)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function SemesterPage({ params }: PageProps<"/learn/[branch]/[sem]">) {
  return (
    <Suspense fallback={<Skeleton cards={6} />}>
      <Subjects params={params} />
    </Suspense>
  );
}

async function Subjects({ params }: { params: PageProps<"/learn/[branch]/[sem]">["params"] }) {
  const { branch: id, sem: semParam } = await params;
  const branch = getBranch(id);
  if (!branch || !isValidSemester(semParam)) notFound();

  const sem = getSemester(branch, semParam);
  const base = `/learn/${branch.id}/${semParam}`;

  return (
    <>
      <Crumbs
        items={[
          { href: "/learn", label: "Branches" },
          { href: `/learn/${branch.id}`, label: branch.short },
          { href: base, label: `Sem ${semParam}` },
        ]}
      />
      <PageHead title={`Semester ${semParam}`}>
        {sem
          ? `${branch.short} · ${semesterCredits(sem)} credits. Open a subject for its syllabus, notes and PYQs.`
          : `We don't have the ${branch.short} course structure for this semester yet.`}
      </PageHead>

      {sem && sem.n <= 2 && branch.id !== "ece" && (
        <p className="-mt-6 mb-10 max-w-[60ch] text-small text-ink-soft">
          First-year subjects are common to all branches. Your branch may take Chemistry and Physics in the other
          semester.
        </p>
      )}

      {sem &&
        sections.map(({ kind, label }) => {
          const slots = sem.slots.filter((s) => s.kind === kind);
          if (!slots.length) return null;
          return (
            <section key={kind} className="mb-10">
              <h2 className="mb-4 font-mono text-small tracking-widest text-ink-soft uppercase">{label}</h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {slots.map((s) => (
                  <SlotCard key={"code" in s ? s.code : s.group} slot={s} base={base} />
                ))}
              </div>
            </section>
          );
        })}
    </>
  );
}
