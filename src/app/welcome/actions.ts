"use server";

import { redirect } from "next/navigation";
import { hostelsAt, profileError } from "@/lib/campus";
import { safeNext } from "@/lib/safe-next";
import { createClient } from "@/lib/supabase/server";

export type WelcomeState = { error?: string };

export async function saveProfile(_prev: WelcomeState, form: FormData): Promise<WelcomeState> {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) redirect("/signin");

  const profile = {
    name: String(form.get("name") ?? "").trim().replace(/\s+/g, " "),
    campus: String(form.get("campus") ?? ""),
    branch: String(form.get("branch") ?? ""),
    batch_year: Number(form.get("batch_year")),
  };
  const wrong = profileError(profile);
  if (wrong) return { error: wrong };

  const hostels = hostelsAt(profile.campus);
  const hostel = hostels.length ? String(form.get("hostel") ?? "") : null;
  if (hostel !== null && !hostels.some((h) => h.id === hostel)) return { error: "Pick your hostel." };

  const failed = { error: "Couldn't save your profile. Try again." };
  const saved = await supabase.from("profiles").upsert({ id: userId, ...profile }, { onConflict: "id" });
  if (saved.error) return failed;
  const own = await supabase.from("profile_private").upsert({ id: userId, hostel }, { onConflict: "id" });
  if (own.error) return failed;

  redirect(safeNext(form.get("next")));
}
