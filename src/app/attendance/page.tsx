import type { Metadata } from "next";
import { AttendanceTracker } from "@/components/attendance/AttendanceTracker";
import { Nav } from "@/components/landing/Nav";
import { container } from "@/components/learn/Shell";
import { getChanges } from "@/lib/date-changes";

export const metadata: Metadata = {
  title: "Attendance · Paropkar",
  description: "Mark each class with one tap, and know how many you can still miss while staying at 75%.",
};

export default async function AttendancePage() {
  const { changes } = await getChanges();
  return (
    <>
      <Nav />
      <main className={`${container} flex-1 pt-6 pb-16 sm:pt-12`}>
        <AttendanceTracker changes={changes} />
      </main>
    </>
  );
}
