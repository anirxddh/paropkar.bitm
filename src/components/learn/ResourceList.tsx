import { cacheLife, cacheTag } from "next/cache";
import { RESOURCE_COLUMNS, resourcesTag, type Kind, type Resource } from "@/lib/resources";
import { createPublicClient } from "@/lib/supabase/public";
import { Resources } from "./Resources";

// Cached per subject and shared by every visitor, so browsing costs almost no
// database reads. Uploads and deletes expire the cache at once; votes refresh
// it lazily.
async function getResources(code: string): Promise<Resource[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(resourcesTag(code));

  const { data, error } = await createPublicClient()
    .from("resources")
    .select(RESOURCE_COLUMNS)
    .eq("subject_code", code)
    .order("upvotes", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(400);
  return error ? [] : (data as Resource[]);
}

export async function ResourceList({ code, title, kind, base }: { code: string; title: string; kind: Kind; base: string }) {
  const all = await getResources(code);
  return (
    <Resources
      items={all.filter((r) => r.kind === kind)}
      hasPapers={all.some((r) => r.kind === "pyq")}
      code={code}
      title={title}
      kind={kind}
      base={base}
    />
  );
}

export function ListSkeleton() {
  return (
    <div aria-hidden className="grid animate-pulse gap-3">
      <div className="mb-4 h-11 w-64 rounded-lg bg-ink-2" />
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-[90px] rounded-2xl border border-line bg-ink-2" />
      ))}
    </div>
  );
}
