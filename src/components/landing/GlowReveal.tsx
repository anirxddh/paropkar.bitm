"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * "Glow" section transition from SKILLS/PREM-WEBSITE §3, without GSAP.
 *
 * The section is taller than the screen and its stage sticks to the top. The ink dome with
 * a marigold edge starts rising as soon as the section enters the screen (while the
 * open-source band is still visible), so there is no stretch of empty paper. The footer
 * fades in once the dome covers the screen.
 *
 * Smoothness: scroll sets a target, and each frame the value eases 18% of the way toward
 * it, so the glow glides instead of jumping with each wheel tick.
 *
 * With reduced motion (or before JS runs) it is a plain ink footer: nothing is hidden.
 */
const EASE = 0.18;
const MAX_G = 150; // dome size at the end; ~130 already covers the whole screen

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
    let current = -1; // -1: not drawn yet, jump straight to the target

    const target = () => {
      const vh = window.innerHeight;
      const r = el.getBoundingClientRect();
      // 0 when the section's top enters at the bottom of the screen,
      // 1 when the section's bottom meets the bottom of the screen.
      return Math.min(1, Math.max(0, (vh - r.top) / r.height));
    };

    const draw = (p: number) => {
      // Ease-in: the dome starts small (paper and the marigold edge show as it enters),
      // then speeds up and covers the screen once the stage has stuck to the top.
      el.style.setProperty("--g", String(p ** 1.6 * MAX_G));
      el.style.setProperty("--copy", String(Math.min(1, Math.max(0, (p - 0.78) / 0.17))));
    };

    const tick = () => {
      // Before the stage sticks, only its top part is on screen. Keep the dome's base on the
      // screen's bottom edge (not the stage's), so it is visible from the first pixel.
      const vh = window.innerHeight;
      const top = el.getBoundingClientRect().top;
      el.style.setProperty("--base", `${Math.round(Math.min(vh, vh - top))}px`);

      const t = target();
      current = current < 0 ? t : current + (t - current) * EASE;
      if (Math.abs(t - current) < 0.0005) current = t;
      draw(current);
      frame = current === t ? 0 : requestAnimationFrame(tick);
    };

    const wake = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };

    tick();
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("resize", wake);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", wake);
      window.removeEventListener("resize", wake);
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
