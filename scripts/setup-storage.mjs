// One-time setup for the Backblaze B2 bucket: lets the site's pages upload to
// it (CORS) and clears out replaced or deleted copies after a day. Run again
// with your live address once the site is online:
//
//   node --env-file=.env.local scripts/setup-storage.mjs
//   node --env-file=.env.local scripts/setup-storage.mjs https://your-site.com
//
// Changing bucket settings can need a key that isn't limited to one bucket. If
// so, put a temporary one in B2_SETUP_KEY_ID and B2_SETUP_APPLICATION_KEY.
const env = process.env;
const keyId = env.B2_SETUP_KEY_ID || env.B2_KEY_ID;
const key = env.B2_SETUP_APPLICATION_KEY || env.B2_APPLICATION_KEY;
const bucketName = env.B2_BUCKET;
const origins = ["http://localhost:3000", ...process.argv.slice(2).map((o) => new URL(o).origin)];

function stop(message) {
  console.error(message);
  process.exit(1);
}

if (!keyId || !key || !bucketName) stop("Fill in B2_KEY_ID, B2_APPLICATION_KEY and B2_BUCKET in .env.local first.");

async function call(url, init) {
  const res = await fetch(url, init);
  const body = await res.json().catch(() => ({}));
  if (!res.ok) stop(`Backblaze said no (${res.status} ${body.code ?? ""}): ${body.message ?? "no details"}`);
  return body;
}

const auth = await call("https://api.backblazeb2.com/b2api/v4/b2_authorize_account", {
  headers: { authorization: `Basic ${Buffer.from(`${keyId}:${key}`).toString("base64")}` },
});
const { apiUrl, s3ApiUrl, allowed } = auth.apiInfo.storageApi;
const post = (name, body) =>
  call(`${apiUrl}/b2api/v4/${name}`, {
    method: "POST",
    headers: { authorization: auth.authorizationToken, "content-type": "application/json" },
    body: JSON.stringify({ accountId: auth.accountId, ...body }),
  });

if (!allowed.capabilities.includes("writeBuckets"))
  stop("This key can't change bucket settings. Make a temporary key for all buckets and set B2_SETUP_KEY_ID and B2_SETUP_APPLICATION_KEY.");

const { buckets } = await post("b2_list_buckets", { bucketName });
const bucket = buckets[0];
if (!bucket) stop(`No bucket called "${bucketName}" in this account.`);
if (bucket.bucketType !== "allPrivate") stop(`"${bucketName}" is public. Set it to Private in Backblaze, then run this again.`);

await post("b2_update_bucket", {
  bucketId: bucket.bucketId,
  corsRules: [
    {
      corsRuleName: "paropkarUploads",
      allowedOrigins: origins,
      allowedOperations: ["s3_put", "s3_get", "s3_head"],
      allowedHeaders: ["authorization", "content-type", "x-amz-content-sha256", "x-amz-date"],
      exposeHeaders: [],
      maxAgeSeconds: 3600,
    },
  ],
  lifecycleRules: [{ fileNamePrefix: "", daysFromUploadingToHiding: null, daysFromHidingToDeleting: 1 }],
});

console.log(`Done. "${bucketName}" is private and accepts uploads from: ${origins.join(", ")}`);
console.log(`B2_ENDPOINT should be: ${new URL(s3ApiUrl).host}`);
