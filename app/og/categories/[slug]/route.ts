import { ogCard } from "@/lib/og/card";
import { categoryLabel, listCategories, listPoems } from "@/lib/public/data";
import { displayTitle } from "@/lib/seo/text";
import { decodeSegment } from "@/lib/seo/urls";

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const slug = decodeSegment((await params).slug);
  return ogCard(request, async () => {
    const category = (await listCategories()).find((item) => item.slug === slug);
    if (!category) return null;
    const { poems } = await listPoems({ sort: "loved", categoryId: category.id, limit: 3 });
    return {
      title: `${categoryLabel(category)} ግጥሞች`,
      lines: poems.map((poem) => displayTitle(poem.title, poem.body)),
      footer: `${category.poem_count} ግጥሞች`,
    };
  });
}
