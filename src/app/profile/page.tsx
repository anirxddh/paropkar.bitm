import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthFrame } from "@/components/auth/AuthFrame";
import { ProfileView, type Upload } from "@/components/profile/ProfileView";
import { currentSemester, joiningYears } from "@/lib/campus";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Profile · Paropkar", robots: { index: false } };

export default function ProfilePage() {
  return (
    <AuthFrame width="profile">
      <Suspense fallback={<Loading />}>
        <Profile />
      </Suspense>
    </AuthFrame>
  );
}

async function Profile() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/signin?next=/profile");
  const id = data.user.id;

  const [profile, own, uploads] = await Promise.all([
    supabase.from("profiles").select("name, campus, branch, batch_year").eq("id", id).maybeSingle(),
    supabase.from("profile_private").select("hostel").eq("id", id).maybeSingle(),
    supabase
      .from("resources")
      .select("id, title, subject_code, size_bytes, pages, upvotes, status")
      .eq("uploader", id)
      .order("created_at", { ascending: false }),
  ]);
  if (profile.error) throw new Error("Couldn't load the profile");
  if (!profile.data) redirect("/welcome?next=/profile");

  return (
    <ProfileView
      email={data.user.email ?? ""}
      profile={{ ...profile.data, hostel: own.data?.hostel ?? null }}
      semester={currentSemester(profile.data.batch_year)}
      years={joiningYears()}
      uploads={(uploads.data ?? []) as Upload[]}
    />
  );
}

function Loading() {
  return (
    <div aria-hidden className="grid animate-pulse gap-8">
      <div className="h-16 w-64 rounded-lg bg-ink-2" />
      <div className="h-32 rounded-2xl bg-ink-2" />
      <div className="h-32 rounded-2xl bg-ink-2" />
    </div>
  );
}
