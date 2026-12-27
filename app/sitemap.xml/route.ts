import { sitemapFiles, xmlResponse } from "@/lib/public/sitemaps";
import { sitemapIndexXml } from "@/lib/seo/xml";

// Reads the database, which is not available while building.
export const dynamic = "force-dynamic";

export async function GET() {
  return xmlResponse(sitemapIndexXml(await sitemapFiles()));
}
