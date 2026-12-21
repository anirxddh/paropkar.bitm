import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthFrame } from "@/components/auth/AuthFrame";
import { WelcomeForm } from "@/components/auth/WelcomeForm";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Welcome · Paropkar", robots: { index: false } };

export default function WelcomePage({ searchParams }: PageProps<"/welcome">) {
  return (
    <AuthFrame>
      <h1 className="font-mono text-heading font-bold">Welcome to Paropkar</h1>
      <p className="mt-3 mb-8 text-ink-soft">
        Three quick details so uploads show the right campus and branch. You can change them later.
      </p>
      <Suspense fallback={<div aria-hidden className="h-96 animate-pulse rounded-xl bg-ink-2" />}>
        <Form searchParams={searchParams} />
      </Suspense>
    </AuthFrame>
  );
}

async function Form({ searchParams }: { searchParams: PageProps<"/welcome">["searchParams"] }) {
  const { next: nextParam } = await searchParams;
  const next = typeof nextParam === "string" && nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/";

  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/signin?next=/welcome");

  const { data: profile } = await supabase.from("profiles").select("id").eq("id", data.user.id).maybeSingle();
  if (profile) redirect(next);

  const meta = data.user.user_metadata as { full_name?: string; name?: string };
  return <WelcomeForm defaultName={meta.full_name ?? meta.name ?? ""} next={next} />;
}
