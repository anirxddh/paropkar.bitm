"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type WelcomeState = { error?: string };

const CAMPUSES = ["mesra", "deoghar", "jaipur", "noida", "patna"];
const BRANCHES = ["cse", "ece", "eee", "mech", "other"];

export async function saveProfile(_prev: WelcomeState, form: FormData): Promise<WelcomeState> {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) redirect("/signin");

  const name = String(form.get("name") ?? "").trim().replace(/\s+/g, " ");
  const campus = String(form.get("campus") ?? "");
  const branch = String(form.get("branch") ?? "");
  const batch = Number(form.get("batch_year"));
  const nextRaw = String(form.get("next") ?? "/");
  const next = nextRaw.startsWith("/") && !nextRaw.startsWith("//") ? nextRaw : "/";

  if (name.length < 1 || name.length > 80) return { error: "Enter your name (up to 80 characters)." };
  if (!CAMPUSES.includes(campus)) return { error: "Pick your campus." };
  if (!BRANCHES.includes(branch)) return { error: "Pick your branch." };
  if (!Number.isInteger(batch) || batch < 2015 || batch > 2040) return { error: "Pick your batch year." };

  const { error } = await supabase
    .from("profiles")
    .upsert({ id: userId, name, campus, branch, batch_year: batch }, { onConflict: "id" });
  if (error) return { error: "Couldn't save your profile. Try again." };

  redirect(next);
}
