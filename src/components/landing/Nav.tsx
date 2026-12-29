import Link from "next/link";
import { NavActions } from "@/components/nav/NavActions";

export function Brand() {
  return (
    <span className="flex items-baseline gap-2 whitespace-nowrap">
      <span className="font-mono text-[1.15rem] font-bold tracking-tight">Paropkar · </span>
      <span className="hidden text-small text-ink-soft min-[360px]:inline" lang="hi">
        परोपकार
      </span>
    </span>
  );
}

// The same bar on every page: campus, All tools, GitHub and the account. On
// phones, campus and GitHub move into the account menu.
export function Nav() {
  return (
    <nav aria-label="Main" className="sticky top-0 z-50 border-b border-line bg-ink/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1180px] items-center justify-between gap-4 px-[clamp(1.25rem,5vw,3rem)] py-3">
        <Link href="/" aria-label="Paropkar home" className="flex min-h-11 items-center">
          <Brand />
        </Link>
        <NavActions />
      </div>
    </nav>
  );
}
