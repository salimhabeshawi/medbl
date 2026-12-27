import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo/urls";

/**
 * Only addresses that are never worth a visit are listed. /favorites, /search,
 * and the sign-in pages are left out on purpose: they answer "noindex", and a
 * crawler has to be able to fetch a page to see that.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/moderate", "/auth", "/profile", "/my-submissions", "/submit"],
    },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
