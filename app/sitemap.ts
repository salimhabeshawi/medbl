import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://medbl.et"
  ).replace(/\/+$/, "");
  const now = new Date();

  return [
    { url: `${siteUrl}/`, lastModified: now, priority: 1 },
    { url: `${siteUrl}/home`, lastModified: now, priority: 0.9 },
    { url: `${siteUrl}/poems`, lastModified: now, priority: 0.8 },
    { url: `${siteUrl}/poets`, lastModified: now, priority: 0.8 },
    { url: `${siteUrl}/terms`, lastModified: now, priority: 0.3 },
    { url: `${siteUrl}/privacy`, lastModified: now, priority: 0.3 },
  ];
}
