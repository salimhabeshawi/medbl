import type { createClient } from "@/lib/supabase/server";

export type PoetHighlight = {
  views: number;
  /** The most-liked poem, or the most-read one when nothing is liked yet. */
  topPoemTitle: string | null;
  topPoemLikes: number;
};

/**
 * Reads and the standout poem for each poet card on a page. Failure is not an
 * error worth showing: the cards simply leave these details out.
 */
export async function getPoetHighlights(
  supabase: Awaited<ReturnType<typeof createClient>>,
  poetIds: string[],
): Promise<Map<string, PoetHighlight>> {
  if (poetIds.length === 0) return new Map();
  const { data } = await supabase.rpc("get_poet_highlights", {
    p_poet_ids: poetIds,
  });
  const rows = (data ?? []) as {
    poet_id: string;
    views_count: number;
    top_poem_title: string | null;
    top_poem_likes: number | null;
  }[];
  return new Map(
    rows.map((row) => [
      row.poet_id,
      {
        views: Number(row.views_count ?? 0),
        topPoemTitle: row.top_poem_title,
        topPoemLikes: Number(row.top_poem_likes ?? 0),
      },
    ]),
  );
}
