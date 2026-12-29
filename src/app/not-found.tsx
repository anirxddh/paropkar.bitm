import type { Metadata } from "next";
import { Nav } from "@/components/landing/Nav";
import { NotHere } from "@/components/NotHere";
import { container } from "@/components/learn/Shell";

export const metadata: Metadata = { title: "Not found · Paropkar" };

export default function NotFound() {
  return (
    <>
      <Nav />
      <main className={`${container} flex flex-1 items-center py-16`}>
        <NotHere />
      </main>
    </>
  );
}
