"use server";

import { revalidateTag } from "next/cache";
import { REPORT_REASONS, resourcesTag, type ReportReason } from "@/lib/resources";
import { createClient } from "@/lib/supabase/server";

type Result = { ok: true } | { ok: false; error: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CODE = /^[A-Z]{2,3}[0-9]{5}$/;

async function signedIn() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return { supabase, userId: data?.claims.sub as string | undefined };
}

export async function setVote(id: string, code: string, on: boolean): Promise<Result> {
  if (!UUID.test(id) || !CODE.test(code)) return { ok: false, error: "Something went wrong." };
  const { supabase, userId } = await signedIn();
  if (!userId) return { ok: false, error: "Sign in to upvote." };

  const { error } = on
    ? await supabase.from("resource_votes").upsert({ resource_id: id, user_id: userId }, { ignoreDuplicates: true })
    : await supabase.from("resource_votes").delete().eq("resource_id", id).eq("user_id", userId);
  if (error) return { ok: false, error: "Couldn't save your vote." };

  // Counts can lag a little for other visitors; the voter sees theirs at once.
  revalidateTag(resourcesTag(code), "max");
  return { ok: true };
}

export async function report(id: string, code: string, reason: ReportReason): Promise<Result> {
  if (!UUID.test(id) || !CODE.test(code) || !(reason in REPORT_REASONS))
    return { ok: false, error: "Something went wrong." };
  const { supabase, userId } = await signedIn();
  if (!userId) return { ok: false, error: "Sign in to report." };

  const { error } = await supabase.from("resource_reports").insert({ resource_id: id, user_id: userId, reason });
  if (error && error.code !== "23505") return { ok: false, error: "Couldn't send the report." };

  revalidateTag(resourcesTag(code), "max");
  return { ok: true };
}
