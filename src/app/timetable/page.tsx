import type { Metadata } from "next";
import { Nav } from "@/components/landing/Nav";
import { container } from "@/components/learn/Shell";
import { Timetable } from "@/components/timetable/Timetable";
import { getChanges } from "@/lib/date-changes";

export const metadata: Metadata = {
  title: "Timetable · Paropkar",
  description: "Build your week once. See your next class, with holidays and mid-sems already left out.",
};

export default async function TimetablePage() {
  const { changes } = await getChanges();
  return (
    <>
      <Nav />
      <main className={`${container} flex-1 pt-6 pb-16 sm:pt-12`}>
        <Timetable changes={changes} />
      </main>
    </>
  );
}
