import { ogCard } from "@/lib/og/card";
import { getPoet, getPoetPoems } from "@/lib/public/data";
import { displayTitle } from "@/lib/seo/text";
import { decodeSegment } from "@/lib/seo/urls";

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const slug = decodeSegment((await params).slug);
  return ogCard(request, async () => {
    const poet = await getPoet("slug", slug);
    if (!poet) return null;
    const poems = await getPoetPoems(poet.id);
    return {
      title: poet.name_am,
      lines: poems.slice(0, 3).map(({ poem }) => displayTitle(poem.title, poem.body ?? "")),
      footer: `${poems.length} ግጥሞች`,
    };
  });
}
