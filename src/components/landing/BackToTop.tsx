"use client";

import { ArrowUp } from "lucide-react";
import { useEffect, useState } from "react";

// Small arrow in the bottom-right corner. It appears once you've scrolled past the first
// screen and takes you back to the top (smoothly, unless the visitor prefers reduced motion:
// globals.css then switches scroll-behavior back to instant).
export function BackToTop() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    // Cheap enough to run on every scroll event; React skips the render when the value is unchanged.
    const check = () => setShow(window.scrollY > window.innerHeight * 0.8);
    check();
    window.addEventListener("scroll", check, { passive: true });
    return () => window.removeEventListener("scroll", check);
  }, []);

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0 })}
      aria-label="Back to top"
      title="Back to top"
      tabIndex={show ? 0 : -1}
      aria-hidden={!show}
      className={`fixed right-[clamp(1rem,3vw,2rem)] bottom-[max(clamp(1rem,3vw,2rem),env(safe-area-inset-bottom))] z-40 grid size-11 place-items-center rounded-full bg-marigold text-ink shadow-[0_8px_24px_-8px_rgb(0_0_0/0.6)] transition duration-300 hover:-translate-y-0.5 hover:bg-marigold-hover ${
        show ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0"
      }`}
    >
      <ArrowUp size={20} aria-hidden />
    </button>
  );
}
