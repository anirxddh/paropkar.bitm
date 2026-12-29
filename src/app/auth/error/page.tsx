import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthFrame, AuthHead } from "@/components/auth/AuthFrame";
import { primary } from "@/components/ui/styles";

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
      <AuthHead title={m.title}>{m.body}</AuthHead>
      <Link href="/signin" className={primary}>
        Try again <ArrowRight size={16} aria-hidden />
      </Link>
    </>
  );
}
