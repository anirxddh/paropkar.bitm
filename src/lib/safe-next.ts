/** Where to go after signing in. Same-site paths only, so a link can't bounce
 *  someone to another site. Parsed the way browsers do, which catches tricks
 *  like "/\evil.com" as well as "//evil.com". */
export function safeNext(next: unknown) {
  if (typeof next !== "string" || !next.startsWith("/")) return "/";
  try {
    const url = new URL(next, "http://same.site");
    const path = url.pathname + url.search + url.hash;
    return url.origin === "http://same.site" && !path.startsWith("//") ? path : "/";
  } catch {
    return "/";
  }
}
