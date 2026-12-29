import { ArrowUpRight, ChevronDown } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import type { Slot, SlotKind } from "@/data/curriculum";
import { ElectiveCard } from "@/components/learn/ElectiveCard";
import { cardBase, cardLink, PageHead, Skeleton } from "@/components/learn/Shell";
import { secondary } from "@/components/ui/styles";
import {
  branches,
  courseTitle,
  creditsLabel,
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
];

function SlotCard({ slot, base }: { slot: Slot; base: string }) {
  if ("options" in slot && slot.options.length > 0)
    return (
      <ElectiveCard
        group={slot.group}
        title={slot.title}
        detail={`${creditsLabel(slot.credits)}, ${slot.options.length} options`}
        options={slot.options.map((code) => ({ code, title: courseTitle(code), href: `${base}/${code}` }))}
      />
    );

  const open = "code" in slot;
  const body = (
    <>
      <span className="flex items-start justify-between gap-3">
        <span className="font-mono text-small font-semibold text-ink-soft">{open ? slot.code : slot.group}</span>
        {open && (
          <ArrowUpRight size={16} aria-hidden className="shrink-0 text-ink-soft transition group-hover:text-paper" />
        )}
      </span>
      <span>
        <span className="block leading-[1.4] font-semibold">{slot.title}</span>
        <span className="mt-1 block text-small text-ink-soft">
          {creditsLabel(slot.credits)}
          {!open && slot.note && `. ${slot.note}`}
        </span>
      </span>
    </>
  );
  // Open electives are chosen elsewhere, so there is nothing of ours to open.
  if (!open) return <div className={cardBase}>{body}</div>;
  return (
    <Link href={`${base}/${slot.code}`} className={`${cardBase} ${cardLink}`}>
      {body}
    </Link>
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
  const others = sem?.slots.flatMap((s) => ("code" in s && s.kind === "other" ? [s] : [])) ?? [];

  return (
    <>
      <PageHead
        title={`Semester ${semParam}`}
        action={
          <Link href={`/learn/${branch.id}`} className={secondary}>
            Other semesters <ChevronDown size={16} aria-hidden />
          </Link>
        }
      >
        {sem
          ? `${branch.short}, ${creditsLabel(semesterCredits(sem))}. The syllabus is the same on every campus.`
          : `We don't have the ${branch.short} course structure for this semester yet.`}
      </PageHead>

      {sem &&
        sections.map(({ kind, label }) => {
          const slots = sem.slots.filter((s) => s.kind === kind);
          if (!slots.length) return null;
          return (
            <section key={kind} className="mb-6 sm:mb-8">
              <h2 className="mb-3 font-mono text-small font-semibold tracking-widest uppercase">{label}</h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {slots.map((s) => (
                  <SlotCard key={"code" in s ? s.code : s.group} slot={s} base={base} />
                ))}
              </div>
            </section>
          );
        })}

      <div className="grid max-w-[70ch] gap-2 text-small text-ink-soft">
        {others.length > 0 && (
          <p>
            {new Intl.ListFormat("en-GB").format(
              others.map((s) => `${s.title} (${s.code}, ${creditsLabel(s.credits).toLowerCase()})`),
            )}{" "}
            {others.length > 1 ? "have no syllabus or papers, so they have no page." : "has no syllabus or papers, so it has no page."}
          </p>
        )}
        {sem && sem.n <= 2 && branch.id !== "ece" && (
          <p>
            First-year subjects are common to all branches. Your branch may take Chemistry and Physics in the other
            semester.
          </p>
        )}
      </div>
    </>
  );
}
