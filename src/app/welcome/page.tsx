import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthFrame, AuthHead } from "@/components/auth/AuthFrame";
import { WelcomeForm } from "@/components/auth/WelcomeForm";
import { safeNext } from "@/lib/safe-next";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Welcome · Paropkar", robots: { index: false } };

export default function WelcomePage({ searchParams }: PageProps<"/welcome">) {
  return (
    <AuthFrame width="form">
      <AuthHead title="Welcome to Paropkar">This sets up your own campus. You can change it later in Profile.</AuthHead>
      <Suspense fallback={<div aria-hidden className="h-96 animate-pulse rounded-xl bg-ink-2" />}>
        <Form searchParams={searchParams} />
      </Suspense>
    </AuthFrame>
  );
}

async function Form({ searchParams }: { searchParams: PageProps<"/welcome">["searchParams"] }) {
  const next = safeNext((await searchParams).next);

  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/signin?next=/welcome");

  const { data: profile } = await supabase.from("profiles").select("id").eq("id", data.user.id).maybeSingle();
  if (profile) redirect(next);

  const meta = data.user.user_metadata as { full_name?: string; name?: string };
  return <WelcomeForm defaultName={meta.full_name ?? meta.name ?? ""} next={next} />;
}
