import { cacheLife } from "next/cache";
import { branches, courseTitle, semesterCodes } from "@/lib/curriculum";

/** code, title, and every branch and semester that lists it. */
export type SearchEntry = { code: string; title: string; at: [branch: string, sem: number][] };

async function getIndex(): Promise<SearchEntry[]> {
  "use cache";
  cacheLife("max");
  const byCode = new Map<string, SearchEntry>();
  for (const b of branches)
    for (const sem of b.semesters)
      for (const code of semesterCodes(sem)) {
        const entry = byCode.get(code) ?? { code, title: courseTitle(code, sem), at: [] };
        entry.at.push([b.id, sem.n]);
        byCode.set(code, entry);
      }
  return [...byCode.values()];
}

// Subjects for the All tools search. Loaded only when someone opens it, so the
// curriculum never weighs down ordinary pages.
export async function GET() {
  return Response.json(await getIndex(), { headers: { "cache-control": "public, max-age=3600" } });
}
