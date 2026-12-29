"use server";

import { revalidateTag, updateTag } from "next/cache";
import { REPORT_REASONS, resourcesTag, type ReportReason } from "@/lib/resources";
import { deleteObject } from "@/lib/storage";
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

/** Takes down one of the student's own files, for good. */
export async function deleteUpload(id: string): Promise<Result> {
  if (!UUID.test(id)) return { ok: false, error: "Something went wrong." };
  const { supabase, userId } = await signedIn();
  if (!userId) return { ok: false, error: "Sign in again to delete it." };

  // The database also refuses to delete anyone else's file. Its key comes back
  // from the deleted row, never from the browser.
  const { data, error } = await supabase
    .from("resources")
    .delete()
    .eq("id", id)
    .eq("uploader", userId)
    .select("subject_code, file_key")
    .maybeSingle();
  if (error) return { ok: false, error: "Couldn't delete it. Try again." };

  // No row means it's already gone, for example deleted in another tab.
  if (data) {
    const removed = await deleteObject(data.file_key).catch(() => false);
    if (!removed) console.error(`Listing deleted, but its file is still stored: ${data.file_key}`);
    updateTag(resourcesTag(data.subject_code));
  }
  return { ok: true };
}
