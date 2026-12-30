import type { Metadata } from "next";
import { Nav } from "@/components/landing/Nav";
import { container } from "@/components/learn/Shell";
import { Library } from "@/components/library/Library";

export const metadata: Metadata = {
  title: "Library Deadlines · Paropkar",
  description: "Keep track of your library books, and see how many days are left on each one.",
};

export default function LibraryPage() {
  return (
    <>
      <Nav />
      <main className={`${container} flex-1 pt-6 pb-16 sm:pt-12`}>
        <Library />
      </main>
    </>
  );
}
