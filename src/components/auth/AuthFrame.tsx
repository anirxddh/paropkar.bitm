import type { ReactNode } from "react";
import { Nav } from "@/components/landing/Nav";

const widths = { narrow: "max-w-md", form: "max-w-[560px]", profile: "max-w-[640px]" };

/** One centred column: sign-in, welcome, profile and error pages. */
export function AuthFrame({ width = "narrow", children }: { width?: keyof typeof widths; children: ReactNode }) {
  return (
    <>
      <Nav />
      <main className="flex-1 px-[clamp(1.25rem,5vw,3rem)] pt-8 pb-16 sm:py-20">
        <div className={`mx-auto w-full ${widths[width]}`}>{children}</div>
      </main>
    </>
  );
}

export function AuthHead({ title, children }: { title: string; children: ReactNode }) {
  return (
    <header className="mb-8 grid gap-2">
      <h1 className="font-mono text-heading font-semibold">{title}</h1>
      <p className="text-ink-soft">{children}</p>
    </header>
  );
}
