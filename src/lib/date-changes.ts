import { cacheLife, cacheTag } from "next/cache";
import { CHANGE_COLUMNS, DATES_TAG, todayInIndia, type DateChange } from "./dates";
import { createPublicClient } from "./supabase/public";

/** Students' changes, plus the day this was built. Cached for every visitor and
 *  expired as soon as someone changes a date. */
export async function getChanges(): Promise<{ changes: DateChange[]; today: string }> {
  "use cache";
  cacheTag(DATES_TAG);

  const { data, error } = await createPublicClient()
    .from("date_changes")
    .select(CHANGE_COLUMNS)
    .order("created_at", { ascending: false })
    .limit(500);
  // If the database is down, the college's own dates still show. Try again soon.
  if (error) cacheLife("minutes");
  else cacheLife("hours");
  return { changes: error ? [] : (data as DateChange[]), today: todayInIndia() };
}
