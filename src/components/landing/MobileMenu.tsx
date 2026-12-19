"use client";

import { Menu, X } from "lucide-react";
import { useState } from "react";
import Link from "next/link";

type Link = { href: string; label: string };

// The only client component on the landing page: it needs state for open/closed.
export function MobileMenu({ links }: { links: Link[] }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="md:hidden">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={open ? "Close menu" : "Open menu"}
        className="inline-flex p-1.5 text-paper"
      >
        {open ? <X size={22} /> : <Menu size={22} />}
      </button>

      {open && (
        <div
          id="mobile-menu"
          className="absolute inset-x-0 top-full flex flex-col border-b border-line bg-ink-2 px-[clamp(1.25rem,5vw,3rem)] pb-5"
        >
          {links.map((l) => (
            <Link
              key={l.label}
              href={l.href}
              onClick={() => setOpen(false)}
              className="border-b border-line py-3.5 text-body text-ink-soft last:border-b-0 hover:text-paper"
            >
              {l.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
