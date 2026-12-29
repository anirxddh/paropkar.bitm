// Server-side access to the private Backblaze B2 bucket, through its
// S3-compatible API. The secret key never leaves the server: the browser only
// gets short-lived signatures, one to upload a file and one to open it.
import { AwsClient } from "aws4fetch";

type Storage = { client: AwsClient; base: string };

let cached: Storage | null | undefined;

function storage(): Storage | null {
  if (cached !== undefined) return cached;
  const { B2_KEY_ID, B2_APPLICATION_KEY, B2_BUCKET, B2_ENDPOINT } = process.env;
  const host = B2_ENDPOINT?.replace(/^https?:\/\//, "").replace(/\/+$/, "");
  // The region is part of the endpoint: s3.<region>.backblazeb2.com
  const region = host?.match(/^s3\.([a-z0-9-]+)\.backblazeb2\.com$/)?.[1];
  if (!B2_KEY_ID || !B2_APPLICATION_KEY || !B2_BUCKET || !region) return (cached = null);

  return (cached = {
    client: new AwsClient({
      accessKeyId: B2_KEY_ID,
      secretAccessKey: B2_APPLICATION_KEY,
      service: "s3",
      region,
      retries: 2,
    }),
    base: `https://${host}/${B2_BUCKET}`,
  });
}

export function storageReady() {
  return storage() !== null;
}

function need() {
  const s = storage();
  if (!s) throw new Error("File storage is not configured");
  return s;
}

/**
 * What the browser needs to PUT one file: the URL and signed headers, usable
 * for about 15 minutes. The file's hash is part of the signature, so they can't
 * be used to store anything else. The signature has to travel in headers:
 * Backblaze ignores the hash when the signature is in the URL.
 */
export async function signUpload(key: string, sha256: string) {
  const { client, base } = need();
  const url = `${base}/${key}`;
  const { headers } = await client.sign(url, { method: "PUT", headers: { "x-amz-content-sha256": sha256 } });
  return {
    url,
    headers: {
      authorization: headers.get("authorization")!,
      "x-amz-date": headers.get("x-amz-date")!,
      "x-amz-content-sha256": sha256,
    },
  };
}

const WINDOW_S = 6 * 60 * 60;

/**
 * A URL that opens a file. The signing time is rounded down to a 6-hour
 * window, so repeat visits get the same URL and the browser reuses its copy
 * instead of spending our free download allowance again.
 */
export async function presignOpen(key: string) {
  const { client, base } = need();
  const start = new Date(Math.floor(Date.now() / 1000 / WINDOW_S) * WINDOW_S * 1000);
  const url = new URL(`${base}/${key}`);
  url.searchParams.set("X-Amz-Expires", String(WINDOW_S * 2));
  url.searchParams.set("response-cache-control", `private, max-age=${WINDOW_S}`);
  // Always served as a PDF, whatever type the uploader's browser claimed.
  url.searchParams.set("response-content-type", "application/pdf");
  const signed = await client.sign(url.toString(), {
    method: "GET",
    aws: { signQuery: true, datetime: start.toISOString().replace(/[:-]|\.\d{3}/g, "") },
  });
  return signed.url;
}

/** Size of a stored file, or null if it isn't there. */
export async function objectSize(key: string) {
  const { client, base } = need();
  const res = await client.fetch(`${base}/${key}`, { method: "HEAD" });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Storage HEAD failed: ${res.status}`);
  return Number(res.headers.get("content-length") ?? 0);
}

/** True if the stored file begins with the PDF signature "%PDF-". */
export async function looksLikePdf(key: string) {
  const { client, base } = need();
  const res = await client.fetch(`${base}/${key}`, { headers: { Range: "bytes=0-1023" } });
  if (!res.ok) return false;
  const head = new TextDecoder("latin1").decode(await res.arrayBuffer());
  return head.includes("%PDF-");
}

export async function deleteObject(key: string) {
  const { client, base } = need();
  await client.fetch(`${base}/${key}`, { method: "DELETE" });
}
