import { Nav } from "@/components/landing/Nav";
import { REPO_URL } from "@/components/landing/data";
import { container } from "@/components/learn/Shell";

export default function LearnLayout({ children }: LayoutProps<"/learn">) {
  return (
    <>
      <Nav />
      <main className={`${container} flex-1 py-[clamp(2rem,6vw,4rem)]`}>{children}</main>
      <footer className="border-t border-line">
        <div className={`${container} flex flex-wrap justify-between gap-3 py-6 text-small text-ink-soft`}>
          <p>Syllabus text is from BIT Mesra&apos;s NEP-2020 curriculum books (2024 batch onwards).</p>
          <a href={`${REPO_URL}/issues/new`} target="_blank" rel="noopener noreferrer" className="hover:text-paper">
            Spotted a mistake? Tell us ↗
          </a>
        </div>
      </footer>
    </>
  );
}
