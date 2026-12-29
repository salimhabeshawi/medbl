import "server-only";
import { firstRelation } from "@/lib/relations";
import { categoryPath, poemPath, poetPath } from "@/lib/seo/urls";
import type { createClient } from "@/lib/supabase/server";

/** The public addresses that change with some poems: their own, their poets', their categories'. */
export async function publicPathsOfPoems(
  supabase: Awaited<ReturnType<typeof createClient>>,
  by: { id: string } | { submittedBy: string },
): Promise<string[]> {
  const query = supabase.from("poems").select("poem_number, slug, poets(slug), categories(slug)");
  const { data } = await ("id" in by
    ? query.eq("id", by.id)
    : query.eq("submitted_by", by.submittedBy));
  const paths = (data ?? []).flatMap((poem) => {
    const poet = firstRelation<{ slug: string }>(poem.poets);
    const category = firstRelation<{ slug: string }>(poem.categories);
    return [
      poemPath({ number: poem.poem_number, slug: poem.slug }),
      ...(poet ? [poetPath(poet.slug)] : []),
      ...(category ? [categoryPath(category.slug)] : []),
    ];
  });
  return [...new Set(paths)];
}
