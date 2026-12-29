"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { AuthHead } from "@/components/auth/AuthFrame";
import { notify } from "@/components/ui/Notice";
import { field, label, primary, quiet, secondary } from "@/components/ui/styles";
import { safeNext } from "@/lib/safe-next";
import { createClient } from "@/lib/supabase/client";

const DOMAIN = "bitmesra.ac.in";

/** Where to go after sign-in: ?next=/some/path on this page, same-site only. */
function callbackUrl() {
  const next = new URLSearchParams(window.location.search).get("next");
  const safe = safeNext(next);
  return `${window.location.origin}/auth/callback?next=${encodeURIComponent(safe)}`;
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden>
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
  );
}

export function SignInOptions() {
  const [mode, setMode] = useState<"idle" | "google" | "email" | "sent">("idle");
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function google() {
    setError(null);
    setMode("google");
    const { error } = await createClient().auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: callbackUrl(),
        // Hint Google to show college accounts; the database still enforces it.
        queryParams: { hd: DOMAIN, prompt: "select_account" },
      },
    });
    if (error) {
      setMode("idle");
      setError("Google sign-in isn't available right now. Use the email link below.");
    }
  }

  async function sendLink(e?: React.FormEvent) {
    e?.preventDefault();
    const again = mode === "sent";
    setError(null);
    const address = email.trim().toLowerCase();
    if (!address.endsWith(`@${DOMAIN}`)) {
      setError(`Use your @${DOMAIN} address.`);
      return;
    }
    if (!again) setMode("email");
    setSending(true);
    const { error } = await createClient().auth.signInWithOtp({
      email: address,
      options: { emailRedirectTo: callbackUrl() },
    });
    setSending(false);
    if (error) {
      if (!again) setMode("idle");
      setError(
        /rate|limit|seconds/i.test(error.message)
          ? "Too many links sent just now. Wait a minute and try again."
          : "Couldn't send the link. Check the address and try again.",
      );
      return;
    }
    setMode("sent");
    if (again) notify("Link sent again");
  }

  const problem = error && (
    <p role="alert" className="text-small text-marigold">
      {error}
    </p>
  );

  if (mode === "sent") {
    return (
      <div role="status">
        <AuthHead title="Check your college inbox">
          We sent a sign-in link to <span className="break-words">{email.trim().toLowerCase()}</span>. Open it on this
          device.
        </AuthHead>
        <div className="grid gap-2">
          <button type="button" onClick={() => sendLink()} disabled={sending} className={secondary}>
            {sending ? "Sending…" : "Send it again"}
          </button>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setMode("idle");
            }}
            className={quiet}
          >
            Use a different address
          </button>
          {problem}
        </div>
        <p className="mt-8 text-small text-ink-soft">It can take a minute, and may land in Spam.</p>
      </div>
    );
  }

  return (
    <>
      <AuthHead title="Sign in with your college email">
        Browsing is open to everyone. Sign in to upload, upvote and see your own campus.
      </AuthHead>
      <div className="grid gap-8">
        <button type="button" onClick={google} disabled={mode !== "idle"} className={primary}>
          <span className="grid size-6 place-items-center rounded-full bg-paper">
            <GoogleMark />
          </span>
          {mode === "google" ? "Opening Google…" : "Continue with Google"}
        </button>

        <div className="flex items-center gap-4 text-small text-ink-soft">
          <span className="h-px flex-1 bg-line" />
          or get a link by email
          <span className="h-px flex-1 bg-line" />
        </div>

        <form onSubmit={sendLink} className="grid gap-3">
          <label className="grid gap-2">
            <span className={label}>College email</span>
            <input
              type="email"
              inputMode="email"
              autoComplete="email"
              required
              placeholder={`btech10001.24@${DOMAIN}`}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={field}
            />
          </label>
          <button type="submit" disabled={mode !== "idle"} className={secondary}>
            {sending ? "Sending…" : "Email me a link"} <ArrowRight size={16} aria-hidden />
          </button>
        </form>
        {problem}

        <p className="text-small text-ink-soft">
          Only @{DOMAIN} addresses, from any campus. We store your name, email, campus, hostel, branch and batch, and
          what you share or upvote.{" "}
          <Link href="/privacy" className="text-paper underline underline-offset-4 hover:text-marigold">
            Privacy
          </Link>
        </p>
      </div>
    </>
  );
}
