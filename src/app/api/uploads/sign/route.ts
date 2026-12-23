import { fileKey } from "@/lib/resources";
import { presignUpload, storageReady } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";
import { checkFile, json } from "@/lib/upload-checks";

// Step 1 of an upload: check the file's details and hand back a signed URL
// the browser can PUT the PDF to directly, so large files never pass through
// our server.
export async function POST(request: Request) {
  if (!storageReady()) return json(503, { error: "Uploads aren't switched on yet. Try again soon." });

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) return json(401, { error: "Sign in to upload." });

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const file = checkFile(body);
  if (!file.ok) return json(400, { error: file.error });
  const { code, kind, sha256, size } = file.value;

  const { data: profile } = await supabase.from("profiles").select("id").eq("id", userId).maybeSingle();
  if (!profile) return json(403, { error: "Finish your profile first.", needsProfile: true });

  const { data: existing } = await supabase
    .from("resources")
    .select("subject_code, kind, title")
    .eq("sha256", sha256)
    .maybeSingle();
  if (existing) return json(409, { duplicate: existing });

  const { data: check, error } = await supabase.rpc("check_upload", { p_sha256: sha256, p_bytes: size });
  if (error) return json(500, { error: "Couldn't start the upload. Try again." });
  if (check === "taken") return json(409, { error: "This file was shared before and then taken down." });
  if (check !== "ok") return json(507, { error: "Our storage is full right now. Please try again later." });

  return json(200, { url: await presignUpload(fileKey(kind, code, sha256), sha256) });
}
