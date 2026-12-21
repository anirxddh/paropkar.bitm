import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthFrame } from "@/components/auth/AuthFrame";

export const metadata: Metadata = { title: "Couldn't sign you in · Paropkar", robots: { index: false } };

const messages = {
  domain: {
    title: "That isn't a BIT Mesra email",
    body: "Paropkar is only for BIT Mesra students, so sign-in needs your @bitmesra.ac.in address. If Google picked your personal account, try again and choose your college one.",
  },
  failed: {
    title: "Sign-in didn't go through",
    body: "The link may have expired or already been used. Try signing in again.",
  },
};

export default function AuthErrorPage({ searchParams }: PageProps<"/auth/error">) {
  return (
    <AuthFrame>
      <Suspense fallback={<div aria-hidden className="h-40 animate-pulse rounded-xl bg-ink-2" />}>
        <Message searchParams={searchParams} />
      </Suspense>
    </AuthFrame>
  );
}

async function Message({ searchParams }: { searchParams: PageProps<"/auth/error">["searchParams"] }) {
  const { reason } = await searchParams;
  const m = reason === "domain" ? messages.domain : messages.failed;
  return (
    <>
      <h1 className="font-mono text-heading font-bold">{m.title}</h1>
      <p className="mt-3 text-ink-soft">{m.body}</p>
      <Link
        href="/signin"
        className="mt-8 inline-flex rounded-lg bg-marigold px-5 py-3 font-mono text-small font-semibold text-ink transition hover:bg-marigold-hover"
      >
        Try again
      </Link>
    </>
  );
}
