"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * "Glow" section transition from SKILLS/PREM-WEBSITE §3, without GSAP.
 *
 * The section is taller than the screen and its stage sticks to the top. As you scroll
 * through it, an ink dome with a marigold/jade edge rises from the bottom over the paper
 * band above, fills the screen, and the footer fades in on it.
 *
 * With reduced motion (or before JS runs) it is a plain ink footer: nothing is hidden.
 */
export function GlowReveal({ children }: { children: ReactNode }) {
  const section = useRef<HTMLElement>(null);
  const [on, setOn] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: no-preference)");
    const sync = () => setOn(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const el = section.current;
    if (!on || !el) return;

    let frame = 0;
    const update = () => {
      frame = 0;
      const vh = window.innerHeight;
      const r = el.getBoundingClientRect();
      // 0 when the section's top is 12% down the screen, 1 when its bottom meets the screen's.
      const start = vh * 0.12;
      const p = Math.min(1, Math.max(0, (start - r.top) / (r.height - vh + start)));
      el.style.setProperty("--g", String(p * 170));
      el.style.setProperty("--copy", String(Math.min(1, Math.max(0, (p - 0.8) / 0.18))));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [on]);

  return (
    <section ref={section} className={on ? "glow glow-on" : "glow"}>
      <div className="glow-stage">
        <div className="glow-copy">{children}</div>
      </div>
    </section>
  );
}
