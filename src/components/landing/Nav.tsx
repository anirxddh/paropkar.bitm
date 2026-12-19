import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { MobileMenu } from "./MobileMenu";
import { REPO_URL } from "./data";

// Kept short on purpose: every feature is reached from its bento card.
export const navLinks = [
  { href: "/", label: "Home" },
  { href: REPO_URL, label: "GitHub" },
];

export function Brand() {
  return (
    <span className="flex items-baseline gap-2">
      <span className="font-mono text-[1.15rem] font-bold tracking-tight">Paropkar</span>
      <span className="text-small text-ink-soft" lang="hi">
        परोपकार
      </span>
    </span>
  );
}

// Server component; only the hamburger menu (MobileMenu) runs on the client.
export function Nav() {
  return (
    <nav className="sticky top-0 z-50 border-b border-line bg-ink/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1180px] items-center justify-between px-[clamp(1.25rem,5vw,3rem)] py-4">
        <Link href="/" aria-label="Paropkar home">
          <Brand />
        </Link>

        <div className="hidden items-center gap-7 md:flex">
          {navLinks.map((l) => (
            <Link key={l.label} href={l.href} className="text-small text-ink-soft transition-colors hover:text-paper">
              {l.label}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-3">
          {/* Wired to Google sign-in in Phase 0. */}
          <a
            href="#top"
            className="inline-flex items-center gap-2 rounded-lg bg-marigold px-4 py-2.5 font-mono text-small font-semibold whitespace-nowrap text-ink transition hover:-translate-y-px hover:bg-marigold-hover"
          >
            Sign in <ArrowRight size={15} aria-hidden />
          </a>
          <MobileMenu links={navLinks} />
        </div>
      </div>
    </nav>
  );
}
