import { siteOrigin } from "@/lib/seo/urls";
import { openSearchXml } from "@/lib/seo/xml";

export const dynamic = "force-static";

export function GET() {
  return new Response(openSearchXml(siteOrigin()), {
    headers: { "Content-Type": "application/opensearchdescription+xml; charset=utf-8" },
  });
}
