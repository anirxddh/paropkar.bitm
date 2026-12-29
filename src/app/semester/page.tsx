import type { Metadata } from "next";
import { Nav } from "@/components/landing/Nav";
import { container } from "@/components/learn/Shell";
import { Timeline } from "@/components/semester/Timeline";
import { getChanges } from "@/lib/date-changes";

export const metadata: Metadata = {
  title: "Semester Timeline · Paropkar",
  description: "Days left to the next exam, and every class date, exam and holiday this semester at BIT Mesra's campuses.",
};

export default async function SemesterPage() {
  const { changes, today } = await getChanges();
  return (
    <>
      <Nav />
      <main className={`${container} flex-1 pt-6 pb-16 sm:pt-12`}>
        <Timeline changes={changes} builtOn={today} />
      </main>
    </>
  );
}
