import "server-only";
import { LIMITS } from "@/lib/limits";
import { createPublicClient } from "@/lib/public/client";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { normalizePoemBody } from "@/lib/validation";

export type SnippetPart = { t: string; h: boolean };

export type FoundPoem = {
  id: string;
  poem_number: number;
  slug: string;
  title: string;
  body: string;
  category_id: string | null;
  category_name_am: string | null;
  category_name_en: string | null;
  tags: string[] | null;
  attribution_status: string;
  poet_slug: string;
  poet_name_am: string;
  poet_name_en: string | null;
  snippet: SnippetPart[] | null;
  match_type: "title" | "phrase" | "lines" | "poet" | "similar" | "words";
  total_count: number;
};

export type FoundEntry = {
  kind: "poet" | "category";
  id: string;
  slug: string;
  name_am: string | null;
  name_en: string | null;
  poem_count: number;
};

export type SearchResult =
  | { ok: true; query: string; poems: FoundPoem[]; total: number; poets: FoundEntry[]; categories: FoundEntry[] }
  | { ok: false; query: string; reason: "error" | "rate-limited" };

/** Pasted text, cleaned but with its lines kept: the database matches line by line. */
export function cleanVerseQuery(raw: string): string {
  return [...normalizePoemBody(raw.slice(0, 20_000))].slice(0, LIMITS.verseQueryMax).join("").trim();
}

/** Searches published poems, poets, and categories. See docs/amharic-normalization.md. */
export async function searchEverything(
  raw: string,
  { limit = 20, offset = 0 }: { limit?: number; offset?: number } = {},
): Promise<SearchResult> {
  const query = cleanVerseQuery(raw);
  const empty = { ok: true as const, query, poems: [], total: 0, poets: [], categories: [] };
  if (!query) return empty;

  const client = createPublicClient({ cached: false });
  const allowed = await checkRateLimit(client, "search", await getClientIp());
  if (!allowed.allowed) return { ok: false, query, reason: "rate-limited" };

  const [poems, entries] = await Promise.all([
    client.rpc("search_poems", { p_query: query, p_limit: limit, p_offset: offset }),
    client.rpc("search_directory", { p_query: query, p_limit: 6 }),
  ]);
  if (poems.error) return { ok: false, query, reason: "error" };
  const found = (poems.data ?? []) as FoundPoem[];
  const directory = (entries.data ?? []) as FoundEntry[];
  return {
    ok: true,
    query,
    poems: found,
    total: Number(found[0]?.total_count ?? 0),
    poets: directory.filter(({ kind }) => kind === "poet"),
    categories: directory.filter(({ kind }) => kind === "category"),
  };
}
