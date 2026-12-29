import { revalidateTag } from "next/cache";
import { MAX_UPLOAD_BYTES, fileKey, resourcesTag } from "@/lib/resources";
import { deleteObject, looksLikePdf, objectSize, storageReady } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";
import { checkFile, checkMeta, json } from "@/lib/upload-checks";

// Step 2 of an upload: once the browser has PUT the file to storage, confirm it
// arrived with the size we were told, then list it.
export async function POST(request: Request) {
  if (!storageReady()) return json(503, { error: "Uploads aren't switched on yet." });

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) return json(401, { error: "Sign in to upload." });

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const file = checkFile(body);
  if (!file.ok) return json(400, { error: file.error });
  const meta = checkMeta(body, file.value.kind);
  if (!meta.ok) return json(400, { error: meta.error });

  // Files belong to the uploader's own campus, so it comes from the profile.
  const { data: profile } = await supabase.from("profiles").select("campus").eq("id", userId).maybeSingle();
  if (!profile) return json(403, { error: "Finish your profile first." });

  const { code, kind, sha256, size } = file.value;
  const key = fileKey(kind, code, sha256);

  // Must come before any deleteObject below: a file that's already listed may
  // belong to someone else, so this request must never be able to remove it.
  const { data: check, error: checkError } = await supabase.rpc("check_upload", { p_sha256: sha256, p_bytes: size });
  if (checkError) return json(500, { error: "Couldn't check the upload. Try again." });
  if (check === "taken") return json(409, { error: "Someone has already shared this exact file." });

  const stored = await objectSize(key);
  if (stored === null) return json(400, { error: "The upload didn't arrive. Try again." });
  if (stored !== size || stored > MAX_UPLOAD_BYTES) {
    await deleteObject(key);
    return json(400, { error: "The upload didn't match the file you picked. Try again." });
  }
  if (!(await looksLikePdf(key))) {
    await deleteObject(key);
    return json(400, { error: "Only PDF files can be shared." });
  }

  const { data, error } = await supabase
    .from("resources")
    .insert({ subject_code: code, kind, sha256, file_key: key, size_bytes: size, uploader: userId, campus: profile.campus, ...meta.value })
    .select("id")
    .single();

  if (error) {
    if (error.code === "23505") return json(409, { error: "Someone has already shared this exact file." });
    if (error.hint === "daily_upload_limit" || error.hint === "storage_full") {
      await deleteObject(key);
      return error.hint === "storage_full"
        ? json(507, { error: "Our storage is full right now. Please try again later." })
        : json(429, { error: "You've hit today's limit of 20 files." });
    }
    return json(500, { error: "Couldn't save the upload. Try again." });
  }

  // Expire the cached list right away so the uploader sees their file.
  revalidateTag(resourcesTag(code), { expire: 0 });
  return json(200, { id: data.id });
}
