import type { Metadata } from "next";
import { Nav } from "@/components/landing/Nav";
import { REPO_URL } from "@/components/landing/data";
import { container, PageHead } from "@/components/learn/Shell";

export const metadata: Metadata = {
  title: "Privacy · Paropkar",
  description: "What Paropkar stores about you, why, and how to have it deleted.",
};

const sections = [
  {
    h: "What we store",
    p: [
      "When you sign in: your name, college email, campus, hostel, branch and batch year.",
      "When you contribute: the files you share with their details, your upvotes and reports, and any dates you change on the Semester Timeline.",
      "When you use Timetable or Attendance: your classes, times and rooms, and which classes you were at.",
      "When you use Library Deadlines: the books you add and their due dates.",
      "Browsing without signing in stores nothing about you.",
    ],
  },
  {
    h: "Who can see it",
    p: [
      "Other signed-in students can look up your name, campus, branch and batch year. Your email and hostel are never shown.",
      "Anyone can open the files you share. They are marked with your campus.",
      "Anyone can see a date you change. Only signed-in students see your name next to it.",
      "Your timetable is only yours. If you share it, students in your campus, branch and year can copy it, without seeing whose it is.",
      "Your attendance and library books are never shown to other students, and there is no page where maintainers can see them.",
      "No ads, no trackers, and we never sell or share your data.",
    ],
  },
  {
    h: "Where it lives",
    p: ["Accounts are stored with Supabase, in Mumbai. Files are stored with Backblaze. Both are used only to run the site."],
  },
  {
    h: "Deleting your account",
    p: [
      "Open Profile and choose Delete account. Your profile, timetable, attendance, library books, upvotes and reports go at once. Notes and papers you shared, and dates you changed, stay up without your name, unless you delete the files first.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <>
      <Nav />
      <main className={`${container} flex-1 pt-6 pb-16 sm:pt-12`}>
        <PageHead title="Privacy">Paropkar is run by students, not by BIT Mesra. This is everything it keeps about you.</PageHead>
        <div className="grid max-w-[720px] gap-10">
          {sections.map((s) => (
            <section key={s.h} className="grid gap-3">
              <h2 className="font-semibold">{s.h}</h2>
              {s.p.map((t) => (
                <p key={t} className="text-ink-soft">
                  {t}
                </p>
              ))}
            </section>
          ))}
          <p className="text-small text-ink-soft">
            Questions?{" "}
            <a
              href={`${REPO_URL}/issues/new?title=Privacy+question`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-paper underline underline-offset-4 hover:text-marigold"
            >
              Ask on GitHub
            </a>
            . Last updated December 2026.
          </p>
        </div>
      </main>
    </>
  );
}
