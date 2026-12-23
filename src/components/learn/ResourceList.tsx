import { FileText } from "lucide-react";
import { cacheLife, cacheTag } from "next/cache";
import { RESOURCE_COLUMNS, resourcesTag, type Kind, type Resource } from "@/lib/resources";
import { createPublicClient } from "@/lib/supabase/public";
import { ResourceItems } from "./ResourceItems";
import { UploadButton } from "./UploadDialog";

// Cached per subject and shared by every visitor, so browsing costs almost no
// database reads. Uploads expire the cache at once; votes refresh it lazily.
async function getResources(code: string, kinds: Kind[]): Promise<Resource[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(resourcesTag(code));

  const { data, error } = await createPublicClient()
    .from("resources")
    .select(RESOURCE_COLUMNS)
    .eq("subject_code", code)
    .in("kind", kinds)
    .order("upvotes", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(200);
  return error ? [] : (data as Resource[]);
}

export async function ResourceList({ code, title, kinds }: { code: string; title: string; kinds: Kind[] }) {
  const items = await getResources(code, kinds);
  const what = kinds.includes("pyq") ? "question papers" : "notes";

  return (
    <section aria-label={what} className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-small text-ink-soft">
          {items.length > 0
            ? `${items.length} ${items.length === 1 ? what.replace(/s$/, "") : what}, shared by students on all campuses`
            : `Shared by students on all five campuses`}
        </p>
        <UploadButton code={code} kinds={kinds} />
      </div>

      {items.length > 0 ? (
        <ResourceItems items={items} code={code} />
      ) : (
        <div className="grid place-items-center gap-4 rounded-2xl border border-dashed border-line px-6 py-16 text-center">
          <span className="grid size-12 place-items-center rounded-xl bg-ink-2 text-marigold">
            <FileText size={22} aria-hidden />
          </span>
          <div>
            <p className="font-semibold">
              No {what} for {title} yet
            </p>
            <p className="mx-auto mt-2 max-w-[46ch] text-small text-ink-soft">
              Be the first. Sign in with your BIT Mesra email and share yours with every campus.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
