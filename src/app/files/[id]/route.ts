import { presignOpen, storageReady } from "@/lib/storage";
import { createPublicClient } from "@/lib/supabase/public";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Opens a shared file. The bucket is private, so this looks the file up and
// redirects to a temporary link. Hidden files aren't visible to this client,
// which means reporting a file really does take it down.
export async function GET(_request: Request, { params }: RouteContext<"/files/[id]">) {
  const { id } = await params;
  if (!UUID.test(id)) return new Response("File not found.", { status: 404 });

  const { data, error } = await createPublicClient().from("resources").select("file_key").eq("id", id).maybeSingle();
  if (error) return new Response("Couldn't open the file. Try again.", { status: 502 });
  if (!data) return new Response("This file isn't available any more.", { status: 404 });
  if (!storageReady()) return new Response("Files aren't switched on yet.", { status: 503 });

  return new Response(null, {
    status: 302,
    headers: { location: await presignOpen(data.file_key), "cache-control": "no-store" },
  });
}
