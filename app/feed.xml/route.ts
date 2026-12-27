import { listPoems } from "@/lib/public/data";
import { xmlResponse } from "@/lib/public/sitemaps";
import { displayTitle, poemDescription } from "@/lib/seo/text";
import { absoluteUrl, poemPath, siteOrigin } from "@/lib/seo/urls";
import { rssXml } from "@/lib/seo/xml";

export const dynamic = "force-dynamic";

export async function GET() {
  const { poems } = await listPoems({ limit: 30 });
  return xmlResponse(
    rssXml({
      origin: siteOrigin(),
      items: poems.map((poem) => ({
        title: displayTitle(poem.title, poem.body),
        url: absoluteUrl(poemPath({ number: poem.poem_number, slug: poem.slug })),
        description: poemDescription(poem.body, poem.poet_name_am),
        author: poem.poet_name_am,
        category: poem.category_name_am,
        publishedAt: poem.created_at,
      })),
    }),
    "application/rss+xml",
  );
}
