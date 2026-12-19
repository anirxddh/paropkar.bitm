import { ArrowRight } from "lucide-react";

export function Hero() {
  return (
    <header id="top" className="mx-auto max-w-[1180px] px-[clamp(1.25rem,5vw,3rem)] pt-[clamp(3.5rem,10vw,7.5rem)] pb-[clamp(4rem,8vw,6rem)]">
      <h1 className="mb-7 animate-rise font-mono text-[clamp(2.4rem,6.4vw,5rem)] leading-[1.04] font-bold tracking-tight">
        EVERYTHING YOUR
        <br />
        <span className="text-marigold">SENIOR</span> WISHES
        <br />
        THEY&apos;D HAD.
      </h1>

      <p className="mb-9 max-w-[620px] animate-rise text-body text-paper/80 [animation-delay:100ms]">
        Paropkar means doing good for someone who can&apos;t pay you back. That&apos;s the whole model: notes, PYQs,
        mess menus, and the stuff nobody officially tells you, handed down batch after batch.
      </p>

      <div className="flex animate-rise flex-wrap items-center gap-5 [animation-delay:200ms]">
        {/* Wired to Google sign-in in Phase 0. */}
        <a
          href="#top"
          className="inline-flex items-center gap-2.5 rounded-[10px] bg-marigold px-[22px] py-[15px] font-mono text-[0.95rem] font-semibold text-ink transition hover:-translate-y-0.5 hover:bg-marigold-hover"
        >
          Continue with your BITM email <ArrowRight size={16} aria-hidden />
        </a>
        <a href="#features" className="border-b border-line py-2 text-paper/80 transition hover:border-paper hover:text-paper">
          See what&apos;s inside ↓
        </a>
      </div>

      <p className="mt-4 animate-rise text-small text-ink-soft [animation-delay:280ms]">
        Works with your <strong className="font-medium text-paper">@bitmesra.ac.in</strong> address, any campus, any
        branch.
      </p>
    </header>
  );
}
