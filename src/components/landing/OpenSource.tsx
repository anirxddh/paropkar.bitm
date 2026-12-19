import { ArrowRight } from "lucide-react";
import { GithubMark } from "./GithubMark";
import { REPO_URL } from "./data";

export function OpenSource() {
  return (
    <section id="open-source" className="bg-paper px-[clamp(1.25rem,5vw,3rem)] py-[clamp(3.5rem,8vw,5.5rem)] text-ink">
      <div className="mx-auto max-w-[780px]">
        <span className="mb-6 inline-block -rotate-2 rounded-full border-[1.5px] border-ink px-3.5 py-1.5 font-mono text-[0.72rem] tracking-[0.14em] uppercase">
          Open source
        </span>
        <h2 className="mb-5 font-mono text-heading font-bold">No ads. No paywall. Just students maintaining it.</h2>
        <p className="mb-8 max-w-[600px] text-body text-ink/80">
          Paropkar isn&apos;t an official BIT Mesra project. It&apos;s built and kept honest by students, in the open, on
          GitHub. Missing your campus&apos;s mess menu, or found something broken? The codebase is right there.
        </p>
        <a
          href={REPO_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2.5 rounded-[10px] bg-ink px-5 py-3.5 font-mono text-small font-semibold text-paper transition hover:-translate-y-0.5"
        >
          <GithubMark size={17} /> View the source <ArrowRight size={15} aria-hidden />
        </a>
      </div>
    </section>
  );
}
