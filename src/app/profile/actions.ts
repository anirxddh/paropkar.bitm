"use server";

import { hostelsAt, profileError, type ProfileFields } from "@/lib/campus";
import { createClient } from "@/lib/supabase/server";

type Result = { ok: true } | { ok: false; error: string };
export type Change = Partial<ProfileFields> & { hostel?: string | null };

/** Saves one row of Profile. A new campus always comes with its own hostel. */
export async function updateProfile(change: Change): Promise<Result> {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) return { ok: false, error: "Sign in again to change this." };

  // Copy the known fields one by one: the browser could send anything.
  const fields: Partial<ProfileFields> = {};
  if (change.name !== undefined) fields.name = String(change.name).trim().replace(/\s+/g, " ");
  if (change.campus !== undefined) fields.campus = String(change.campus);
  if (change.branch !== undefined) fields.branch = String(change.branch);
  if (change.batch_year !== undefined) fields.batch_year = Number(change.batch_year);
  const wrong = profileError(fields);
  if (wrong) return { ok: false, error: wrong };

  const failed: Result = { ok: false, error: "Couldn't save it. Try again." };

  let hostel = change.hostel;
  if (fields.campus !== undefined && hostel === undefined) hostel = null;
  if (hostel) {
    const campus =
      fields.campus ?? (await supabase.from("profiles").select("campus").eq("id", userId).maybeSingle()).data?.campus;
    if (!campus) return failed;
    if (!hostelsAt(campus).some((h) => h.id === hostel)) return { ok: false, error: "Pick a hostel on your campus." };
  }

  if (Object.keys(fields).length) {
    const { data, error } = await supabase.from("profiles").update(fields).eq("id", userId).select("id");
    if (error || !data.length) return failed;
  }
  if (hostel !== undefined) {
    const { error } = await supabase.from("profile_private").upsert({ id: userId, hostel }, { onConflict: "id" });
    if (error) return failed;
  }
  return { ok: true };
}

export async function deleteAccount(): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("delete_my_account");
  if (error) return { ok: false, error: "Couldn't delete your account. Try again." };
  await supabase.auth.signOut({ scope: "local" }); // Clears this browser's cookies.
  return { ok: true };
}
