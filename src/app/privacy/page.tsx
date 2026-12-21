import type { Metadata } from "next";
import { Nav } from "@/components/landing/Nav";
import { REPO_URL } from "@/components/landing/data";

export const metadata: Metadata = {
  title: "Privacy · Paropkar",
  description: "What Paropkar stores about you, why, and how to have it deleted.",
};

const sections = [
  {
    h: "What we store",
    p: [
      "When you sign in: your name and college email (from Google or the email link), plus the campus, branch and batch year you pick on first sign-in.",
      "When you contribute: the files you upload, their title, subject and size, and your upvotes and reports.",
      "Browsing without signing in stores nothing about you.",
    ],
  },
  {
    h: "Why",
    p: [
      "The college email keeps Paropkar for BIT Mesra students and makes spam and abuse traceable. Campus and branch label your uploads so others can find them. That's all it's used for.",
    ],
  },
  {
    h: "Who can see it",
    p: [
      "Other signed-in students see your name and campus next to files you upload. Your email is never shown.",
      "No ads, no trackers, no analytics that follow you around, and we never sell or share your data.",
    ],
  },
  {
    h: "Where it lives",
    p: [
      "Accounts and profiles are stored with Supabase (Mumbai region). Uploaded files are stored with Cloudflare R2. Both are used only to run the site.",
    ],
  },
  {
    h: "Deleting your account",
    p: [
      "Open an issue on GitHub (or ask a maintainer) from your college email and we'll delete your account and profile. Files you uploaded stay up unless you ask us to remove them too.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <>
      <Nav />
      <main className="mx-auto w-full max-w-[720px] flex-1 px-[clamp(1.25rem,5vw,3rem)] py-[clamp(2.5rem,7vw,5rem)]">
        <h1 className="font-mono text-big font-bold tracking-tight">Privacy</h1>
        <p className="mt-4 text-ink-soft">
          Paropkar is an independent, student-run project, not run by BIT Mesra. Here is everything it keeps about
          you, in plain words.
        </p>
        <div className="mt-12 grid gap-10">
          {sections.map((s) => (
            <section key={s.h}>
              <h2 className="mb-3 font-mono text-heading font-semibold">{s.h}</h2>
              <div className="grid gap-3 text-paper/90">
                {s.p.map((t) => (
                  <p key={t}>{t}</p>
                ))}
              </div>
            </section>
          ))}
        </div>
        <p className="mt-12 text-small text-ink-soft">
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
      </main>
    </>
  );
}
