import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { GithubMark } from "./GithubMark";
import { REPO_URL } from "./data";

export function Brand() {
  return (
    <span className="flex items-baseline gap-2 whitespace-nowrap">
      <span className="font-mono text-[1.15rem] font-bold tracking-tight">Paropkar · </span>
      <span className="text-small text-ink-soft" lang="hi">
        परोपकार
      </span>
    </span>
  );
}

// Brand on the left, GitHub + Sign in on the right, nothing in the middle.
// Every feature is reached from its bento card, so there is no menu (on any screen size).
export function Nav() {
  return (
    <nav className="sticky top-0 z-50 border-b border-line bg-ink/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1180px] items-center justify-between gap-4 px-[clamp(1.25rem,5vw,3rem)] py-4">
        <Link href="/" aria-label="Paropkar home">
          <Brand />
        </Link>

        <div className="flex items-center gap-2 sm:gap-3">
          <a
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Paropkar on GitHub"
            title="GitHub"
            className="grid size-10 place-items-center rounded-lg text-ink-soft transition-colors hover:bg-ink-2 hover:text-paper"
          >
            <GithubMark size={20} />
          </a>
          {/* Wired to Google sign-in in Phase 0. */}
          <a
            href="#top"
            className="inline-flex items-center gap-2 rounded-lg bg-marigold px-4 py-2.5 font-mono text-small font-semibold whitespace-nowrap text-ink transition hover:-translate-y-px hover:bg-marigold-hover"
          >
            Sign in <ArrowRight size={15} aria-hidden />
          </a>
        </div>
      </div>
    </nav>
  );
}
