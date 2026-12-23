import type { MetadataRoute } from "next";

// Search engines can index the pages but not pull every PDF, which would use
// up the free download allowance.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/files/", "/api/"] } };
}
