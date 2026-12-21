import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Google and the email link both land here with ?code=… (PKCE flow).
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeNext(searchParams.get("next"));

  // Supabase sends errors back as query params, e.g. when the college-email
  // trigger rejects a new account ("Database error saving new user").
  const error = searchParams.get("error_description") ?? searchParams.get("error");
  if (error || !code) {
    const reason = error && /database error/i.test(error) ? "domain" : "failed";
    return NextResponse.redirect(`${origin}/auth/error?reason=${reason}`);
  }

  const supabase = await createClient();
  const { data, error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
  if (exchangeError || !data.user) {
    return NextResponse.redirect(`${origin}/auth/error?reason=failed`);
  }

  // First sign-in: no profile yet, so ask for campus, branch and batch.
  const { data: profile } = await supabase.from("profiles").select("id").eq("id", data.user.id).maybeSingle();
  if (!profile) {
    return NextResponse.redirect(`${origin}/welcome?next=${encodeURIComponent(next)}`);
  }
  return NextResponse.redirect(`${origin}${next}`);
}

/** Only allow same-site paths, so the link can't bounce users to another site. */
function safeNext(next: string | null) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
}
