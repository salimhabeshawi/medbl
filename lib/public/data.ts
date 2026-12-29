import "server-only";
import { cache } from "react";
import { createPublicClient, rowsOrThrow } from "@/lib/public/client";
import { firstRelation } from "@/lib/relations";
import { displayTitle } from "@/lib/seo/text";
import type { PoemRef } from "@/lib/seo/urls";
import type { PoemCardData } from "@/components/poem-card";

export type ListedPoem = {
  id: string;
  poem_number: number;
  slug: string;
  title: string;
  body: string;
  category_id: string | null;
  category_slug: string | null;
  category_name_am: string | null;
  category_name_en: string | null;
  tags: string[] | null;
  attribution_status: string;
  poet_id: string;
  poet_slug: string;
  poet_name_am: string;
  poet_name_en: string | null;
  view_count: number;
  created_at: string;
  like_count: number;
  total_count: number;
};

export type PoemSort =
  | "date_desc" | "date_asc" | "alphabetical" | "likes_desc" | "likes_asc"
  | "views_month" | "loved" | "letter";

export async function listPoems(options: {
  sort?: PoemSort; limit?: number; offset?: number; query?: string;
  categoryId?: string; tag?: string; letter?: string;
}): Promise<{ poems: ListedPoem[]; total: number }> {
  const poems = rowsOrThrow<ListedPoem>(
    await createPublicClient().rpc("list_public_poems", {
      p_sort: options.sort ?? "date_desc",
      p_limit: options.limit ?? 12,
      p_offset: options.offset ?? 0,
      p_query: options.query || null,
      p_category_id: options.categoryId || null,
      p_tag: options.tag || null,
      p_letter: options.letter || null,
    }),
  );
  return { poems, total: Number(poems[0]?.total_count ?? 0) };
}

/** One listing row in the shape PoemCard takes. */
export function toPoemCard(poem: ListedPoem): { poem: PoemCardData; favoriteCount: number } {
  return {
    poem: {
      id: poem.id,
      number: poem.poem_number,
      slug: poem.slug,
      title: poem.title,
      body: poem.body,
      category: poem.category_id
        ? { id: poem.category_id, name_am: poem.category_name_am, name_en: poem.category_name_en }
        : null,
      tags: poem.tags,
      attribution_status: poem.attribution_status,
      poetName: poem.poet_name_am ?? poem.poet_name_en,
      viewCount: poem.view_count ?? 0,
    },
    favoriteCount: Number(poem.like_count ?? 0),
  };
}

export type ListedPoet = {
  id: string; slug: string; name_am: string; name_en: string | null;
  verified: boolean; poems_count: number; likes_count: number; total_count: number;
};

export async function listPoets(options: {
  sort?: string; query?: string; letter?: string; limit?: number; offset?: number;
}): Promise<{ poets: ListedPoet[]; total: number }> {
  const poets = rowsOrThrow<ListedPoet>(
    await createPublicClient().rpc("list_public_poets", {
      p_sort: options.sort ?? "poems_desc",
      p_query: options.query || null,
      p_letter: options.letter || null,
      p_limit: options.limit ?? 12,
      p_offset: options.offset ?? 0,
    }),
  );
  return { poets, total: Number(poets[0]?.total_count ?? 0) };
}

export type PublicCategory = {
  id: string; slug: string; name_am: string | null; name_en: string | null;
  description_am: string | null; poem_count: number;
};

export const categoryLabel = (category: { name_am: string | null; name_en: string | null }) =>
  category.name_am || category.name_en || "";

export const listCategories = cache(async (): Promise<PublicCategory[]> =>
  rowsOrThrow<PublicCategory>(await createPublicClient().rpc("list_public_categories")).map(
    (row) => ({ ...row, poem_count: Number(row.poem_count) }),
  ),
);

export type SiteTotals = { poems: number; poets: number; reads: number; favorites: number };

/** Totals of the published collection, for the landing page. */
export async function getSiteTotals(): Promise<SiteTotals> {
  const supabase = createPublicClient();
  const [totals] = rowsOrThrow<Record<"poems_count" | "poets_count" | "favorites_count", number>>(
    await supabase.rpc("get_site_stats"),
  );
  let reads = 0;
  // The API returns at most 1,000 rows at a time.
  for (let from = 0, size = 1_000; ; from += size) {
    const rows = rowsOrThrow<{ view_count: number }>(
      await supabase.from("poems").select("view_count").order("id").range(from, from + size - 1),
    );
    reads += rows.reduce((sum, row) => sum + row.view_count, 0);
    if (rows.length < size) break;
  }
  return {
    poems: Number(totals?.poems_count ?? 0),
    poets: Number(totals?.poets_count ?? 0),
    reads,
    favorites: Number(totals?.favorites_count ?? 0),
  };
}

export type Letter = { letter: string; count: number };

export const listLetters = cache(async (): Promise<{ poems: Letter[]; poets: Letter[] }> => {
  const rows = rowsOrThrow<{ kind: "poems" | "poets"; letter: string; item_count: number }>(
    await createPublicClient().rpc("browse_letters"),
  );
  // Ethiopic order is code-point order; "#" goes last.
  const of = (kind: "poems" | "poets") =>
    rows
      .filter((row) => row.kind === kind)
      .map((row) => ({ letter: row.letter, count: Number(row.item_count) }))
      .sort((a, b) =>
        a.letter === "#" ? 1 : b.letter === "#" ? -1 : a.letter.codePointAt(0)! - b.letter.codePointAt(0)!,
      );
  return { poems: of("poems"), poets: of("poets") };
});

type PoetRelation = {
  id: string; slug: string; name_am: string; name_en: string | null; verified?: boolean;
};
type CategoryRelation = { id: string; slug: string; name_am: string | null; name_en: string | null };

/** The last letter of a line, filed under the first form of that letter. */
export type LineEnding = { letter: string; family: string; count: number };

export const listLineEndings = cache(async (): Promise<LineEnding[]> => {
  const result = await createPublicClient().rpc("browse_line_endings");
  // The database is updated separately: without the function there is no such index yet.
  if (result.error?.code === "PGRST202") return [];
  return rowsOrThrow<{ letter: string; family: string; poem_count: number }>(result)
    .map(({ letter, family, poem_count }) => ({ letter, family, count: Number(poem_count) }))
    .sort((a, b) => a.letter.codePointAt(0)! - b.letter.codePointAt(0)!);
});

export type EndingPoem = {
  id: string;
  poem_number: number;
  slug: string;
  title: string;
  opening: string;
  poet_name_am: string;
  lines: string[];
  line_count: number;
};

export async function listPoemsByLineEnding(letter: string, limit: number, offset: number) {
  const poems = rowsOrThrow<EndingPoem & { total_count: number }>(
    await createPublicClient().rpc("list_poems_by_line_ending", {
      p_letter: letter,
      p_limit: limit,
      p_offset: offset,
    }),
  );
  return { poems, total: Number(poems[0]?.total_count ?? 0) };
}

export type PublicPoem = PoemRef & {
  id: string; title: string; body: string; tags: string[]; attributionStatus: string;
  source: string | null; viewCount: number; createdAt: string; updatedAt: string;
  poet: PoetRelation | null; category: CategoryRelation | null; canonical: PoemRef | null;
};

const POEM_COLUMNS =
  "id, poem_number, slug, title, body, tags, attribution_status, source, view_count, created_at, updated_at, canonical_poem_id, poets(id, slug, name_am, name_en, verified), categories(id, slug, name_am, name_en)";

/** A published poem by number, or by the database id of an old link. */
export const getPoem = cache(async (key: number | string): Promise<PublicPoem | null> => {
  const client = createPublicClient();
  const { data, error } = await client
    .from("poems")
    .select(POEM_COLUMNS)
    .eq(typeof key === "number" ? "poem_number" : "id", key)
    .maybeSingle();
  if (error) throw new Error(`Public read failed: ${error.message}`);
  if (!data) return null;
  let canonical: PoemRef | null = null;
  if (data.canonical_poem_id) {
    const { data: original } = await client
      .from("poems").select("poem_number, slug").eq("id", data.canonical_poem_id).maybeSingle();
    if (original) canonical = { number: original.poem_number, slug: original.slug };
  }
  return {
    id: data.id,
    number: data.poem_number,
    slug: data.slug,
    title: displayTitle(data.title, data.body),
    body: data.body,
    tags: Array.isArray(data.tags) ? data.tags : [],
    attributionStatus: data.attribution_status,
    source: data.source,
    viewCount: data.view_count ?? 0,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
    poet: firstRelation<PoetRelation>(data.poets) ?? null,
    category: firstRelation<CategoryRelation>(data.categories) ?? null,
    canonical,
  };
});

type CardRow = {
  id: string; poem_number: number; slug: string; title: string; body: string; tags: string[] | null;
  attribution_status: string; view_count: number;
  poets: PoetRelation | PoetRelation[] | null; categories: CategoryRelation | CategoryRelation[] | null;
};

/** Poem cards for known ids, in the given order, with like counts. */
export async function getPoemCards(ids: string[]) {
  if (ids.length === 0) return [];
  const client = createPublicClient();
  const unique = [...new Set(ids)];
  const [poems, likes] = await Promise.all([
    client
      .from("poems")
      .select("id, poem_number, slug, title, body, tags, attribution_status, view_count, poets(id, slug, name_am, name_en), categories(id, slug, name_am, name_en)")
      .in("id", unique),
    client.rpc("get_poem_favorite_counts", { p_poem_ids: unique }),
  ]);
  const byId = new Map(rowsOrThrow<CardRow>(poems).map((row) => [row.id, row]));
  const counts = new Map(
    ((likes.data ?? []) as { poem_id: string; favorite_count: number }[]).map((row) => [
      row.poem_id, Number(row.favorite_count ?? 0),
    ]),
  );
  return unique.flatMap((id) => {
    const row = byId.get(id);
    if (!row) return [];
    const poet = firstRelation(row.poets);
    return [{
      poem: {
        id: row.id, number: row.poem_number, slug: row.slug, title: row.title, body: row.body,
        tags: row.tags, attribution_status: row.attribution_status,
        category: firstRelation(row.categories) ?? null,
        poetName: poet?.name_am ?? poet?.name_en ?? null,
        viewCount: row.view_count ?? 0,
      } satisfies PoemCardData,
      favoriteCount: counts.get(row.id) ?? 0,
    }];
  });
}

export async function getPoemNeighbours(poemId: string) {
  const client = createPublicClient();
  const [adjacent, sameCategory, samePoet, likes] = await Promise.all([
    client.rpc("get_adjacent_poems", { p_poem_id: poemId }),
    client.rpc("get_recommended_same_category", { p_poem_id: poemId, p_limit: 3 }),
    client.rpc("get_recommended_same_poet", { p_poem_id: poemId, p_limit: 3 }),
    client.rpc("get_poem_favorite_counts", { p_poem_ids: [poemId] }),
  ]);
  const row = (adjacent.data?.[0] ?? null) as {
    prev_id: string | null; prev_title: string | null; next_id: string | null; next_title: string | null; total_poems: number;
  } | null;
  const ids = (data: unknown) => ((data ?? []) as { id: string }[]).map(({ id }) => id);
  const categoryIds = ids(sameCategory.data);
  const poetIds = ids(samePoet.data);
  const showAdjacent = Boolean(row && row.total_poems > 1);
  const cards = await getPoemCards([
    ...categoryIds, ...poetIds,
    ...(showAdjacent ? [row!.prev_id, row!.next_id].filter((id): id is string => Boolean(id)) : []),
  ]);
  const byId = new Map(cards.map((card) => [card.poem.id, card]));
  const pick = (list: string[]) => list.flatMap((id) => byId.get(id) ?? []);
  return {
    previous: showAdjacent && row!.prev_id ? byId.get(row!.prev_id)?.poem ?? null : null,
    next: showAdjacent && row!.next_id ? byId.get(row!.next_id)?.poem ?? null : null,
    sameCategory: pick(categoryIds),
    samePoet: pick(poetIds),
    favoriteCount: Number((likes.data?.[0] as { favorite_count?: number } | undefined)?.favorite_count ?? 0),
  };
}

export type PublicPoet = {
  id: string; slug: string; name_am: string; name_en: string | null; bio: string | null;
  birth_year: number | null; death_year: number | null; verified: boolean;
};

const POET_COLUMNS = "id, slug, name_am, name_en, bio, birth_year, death_year, verified";

/** Folk poetry is filed under a stand-in poet who is not a person. */
export const isFolkPoet = (poet: { name_en: string | null }) => poet.name_en === "Folk poetry";

export const getPoet = cache(async (column: "slug" | "id", value: string): Promise<PublicPoet | null> => {
  const { data, error } = await createPublicClient()
    .from("poets").select(POET_COLUMNS).eq(column, value).maybeSingle();
  if (error) throw new Error(`Public read failed: ${error.message}`);
  return data;
});

export const getPoetPoems = cache(async (poetId: string) => {
  const rows = rowsOrThrow<{ id: string }>(
    await createPublicClient()
      .from("poems").select("id").eq("poet_id", poetId).order("created_at", { ascending: false }).limit(1000),
  );
  // Ids go into the address of the request, so they are read in batches.
  const batches: string[][] = [];
  for (let start = 0; start < rows.length; start += 100) {
    batches.push(rows.slice(start, start + 100).map(({ id }) => id));
  }
  return (await Promise.all(batches.map(getPoemCards))).flat();
});

export async function getRelatedPoets(poetId: string) {
  const { data } = await createPublicClient().rpc("get_related_poets", { p_poet_id: poetId, p_limit: 4 });
  return (data ?? []) as { id: string; slug: string; name_am: string; name_en: string | null; poem_count: number }[];
}

/** Where an old poet or category address moved to. */
export async function findMovedSlug(kind: "poet" | "category", slug: string): Promise<string | null> {
  const client = createPublicClient();
  const { data } = await client
    .from("slug_redirects").select("target_id").eq("kind", kind).eq("old_slug", slug).maybeSingle();
  if (!data) return null;
  const { data: target } = await client
    .from(kind === "poet" ? "poets" : "categories").select("slug").eq("id", data.target_id).maybeSingle();
  return target?.slug ?? null;
}

export async function getSitemapEntries(kind: "poems" | "poets" | "categories", page: number, size: number) {
  const { data, error } = await createPublicClient().rpc("sitemap_entries", {
    p_kind: kind, p_page: page, p_size: size,
  });
  if (error) throw new Error(`Public read failed: ${error.message}`);
  return data as { total: number; items: { number: number | null; slug: string; updated_at: string }[] };
}
