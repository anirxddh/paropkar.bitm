import type { Metadata } from "next";
import Link from "next/link";
import { AuthFrame } from "@/components/auth/AuthFrame";
import { SignInOptions } from "@/components/auth/SignInOptions";

export const metadata: Metadata = { title: "Sign in · Paropkar" };

export default function SignInPage() {
  return (
    <AuthFrame>
      <h1 className="font-mono text-heading font-bold">Sign in with your college email</h1>
      <p className="mt-3 mb-8 text-ink-soft">
        Only <span className="text-paper">@bitmesra.ac.in</span> addresses, from any campus. Browsing is open to
        everyone; you need to sign in to upload, upvote or report.
      </p>
      <SignInOptions />
      <p className="mt-10 text-small text-ink-soft">
        We store your name, email, campus, branch and batch, nothing else.{" "}
        <Link href="/privacy" className="text-paper underline underline-offset-4 hover:text-marigold">
          Privacy
        </Link>
      </p>
    </AuthFrame>
  );
}
