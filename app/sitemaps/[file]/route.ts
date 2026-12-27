import { sitemapEntriesFor, xmlResponse } from "@/lib/public/sitemaps";
import { parseSitemapFile, urlsetXml } from "@/lib/seo/xml";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const file = parseSitemapFile((await params).file);
  const entries = file ? await sitemapEntriesFor(file.kind, file.page) : [];
  if (entries.length === 0) return new Response("Not found", { status: 404 });
  return xmlResponse(urlsetXml(entries));
}
