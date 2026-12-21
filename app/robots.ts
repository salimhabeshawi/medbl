import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://medbl.et"
  ).replace(/\/+$/, "");

  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/home", "/poems", "/poets", "/terms", "/privacy"],
      disallow: [
        "/moderate",
        "/profile",
        "/favorites",
        "/my-submissions",
        "/submit",
        "/auth",
        "/api/",
      ],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
