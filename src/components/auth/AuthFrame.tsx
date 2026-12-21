import type { ReactNode } from "react";
import { Nav } from "@/components/landing/Nav";

// Narrow centred card used by sign-in, welcome and error pages.
export function AuthFrame({ children }: { children: ReactNode }) {
  return (
    <>
      <Nav />
      <main className="grid flex-1 place-items-center px-[clamp(1.25rem,5vw,3rem)] py-16">
        <div className="w-full max-w-md">{children}</div>
      </main>
    </>
  );
}
