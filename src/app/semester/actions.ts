"use server";

import { updateTag } from "next/cache";
import { CHANGE_KINDS, DATES_TAG, daysBetween, isDay, todayInIndia, type ChangeKind } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";

type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };
export type NewChange = {
  kind: ChangeKind;
  title: string;
  from: string;
  to: string;
  /** Only the student's own campus, instead of all five. */
  ownCampus: boolean;
  notice: string;
};

const fail = (error: string) => ({ ok: false as const, error });

async function signedIn() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return { supabase, userId: data?.claims.sub as string | undefined };
}

/** Publishes a change at once. The database checks all of this again. */
export async function changeDate(input: NewChange): Promise<Result<{ id: string }>> {
  const { supabase, userId } = await signedIn();
  if (!userId) return fail("Sign in again to update the dates.");

  const title = String(input.title ?? "").trim().replace(/\s+/g, " ");
  const from = String(input.from ?? "");
  const to = String(input.to || from);
  if (!Object.hasOwn(CHANGE_KINDS, input.kind)) return fail("Pick what it is.");
  if (title.length < 2 || title.length > 80) return fail("Give it a name (2 to 80 characters).");
  if (!isDay(from) || !isDay(to)) return fail("Pick the dates.");
  if (to < from) return fail("The last day is before the first.");
  if (daysBetween(from, to) > 60) return fail("That’s longer than 60 days. Check the dates.");
  if (Math.abs(daysBetween(todayInIndia(), from)) > 400) return fail("That’s more than a year away. Check the dates.");

  const notice = noticeUrl(input.notice);
  if (!notice) return fail("Link to the notice on the college website, like https://bitmesra.ac.in/…");

  let campus: string | null = null;
  if (input.ownCampus) {
    const { data } = await supabase.from("profiles").select("campus").eq("id", userId).maybeSingle();
    if (!data) return fail("Finish your profile first.");
    campus = data.campus;
  }

  const { data, error } = await supabase
    .from("date_changes")
    .insert({ kind: input.kind, title, from_date: from, to_date: to, campus, notice_url: notice })
    .select("id")
    .single();
  if (error) return fail(error.hint === "daily_date_limit" ? "That’s 10 changes today. Try again tomorrow." : "Couldn’t publish it. Try again.");

  updateTag(DATES_TAG);
  return { ok: true, id: data.id };
}

/** Takes back the student's own change, while no maintainer has checked it. */
export async function undoChange(id: string): Promise<Result> {
  const { supabase, userId } = await signedIn();
  if (!userId) return fail("Sign in again to undo it.");
  const { data, error } = await supabase.from("date_changes").delete().eq("id", String(id)).eq("added_by", userId).select("id");
  if (error || !data.length) return fail("Couldn’t undo it. Try again.");
  updateTag(DATES_TAG);
  return { ok: true };
}

/** An https link on a college (.ac.in) site, or null. */
function noticeUrl(v: unknown) {
  try {
    const url = new URL(String(v).trim());
    const ok = url.protocol === "https:" && url.hostname.endsWith(".ac.in") && !url.port && !url.username && !url.password;
    return ok && url.href.length <= 500 ? url.href : null;
  } catch {
    return null;
  }
}
