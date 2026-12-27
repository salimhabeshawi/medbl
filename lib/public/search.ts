import "server-only";
import { LIMITS } from "@/lib/limits";
import { createPublicClient } from "@/lib/public/client";
import { checkRateLimit, getClientIp, isKnownRefusal } from "@/lib/rate-limit";
import { normalizePoemBody } from "@/lib/validation";

export type SnippetPart = { t: string; h: boolean };

export type FoundPoem = {
  id: string;
  poem_number: number;
  slug: string;
  title: string;
  /** The opening only. */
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

/** The database stops counting here. */
export const MAX_RESULTS = 1_000;

/** Searches published poems, poets, and categories. See docs/search.md. */
export async function searchEverything(
  raw: string,
  { limit = 20, offset = 0, categoryId }: { limit?: number; offset?: number; categoryId?: string } = {},
): Promise<SearchResult> {
  const query = cleanVerseQuery(raw);
  if (!query) return { ok: true, query, poems: [], total: 0, poets: [], categories: [] };

  const ip = await getClientIp();
  if (isKnownRefusal("search", ip)) return { ok: false, query, reason: "rate-limited" };
  const client = createPublicClient({ cached: false });
  // Side by side: waiting for the check first would double the time of a search.
  const [allowed, poems, entries] = await Promise.all([
    checkRateLimit(client, "search", ip),
    client.rpc("search_poems", {
      p_query: query, p_limit: limit, p_offset: offset,
      ...(categoryId ? { p_category_id: categoryId } : {}),
    }),
    client.rpc("search_directory", { p_query: query, p_limit: 6 }),
  ]);
  if (!allowed.allowed) return { ok: false, query, reason: "rate-limited" };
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

export type FoundPoet = { id: string; slug: string; name_am: string; name_en: string | null };

/** Poets by name, also those without a published poem yet. */
export async function searchPoets(
  raw: string,
  limit = 8,
): Promise<{ ok: true; poets: FoundPoet[] } | { ok: false; reason: "error" | "rate-limited" }> {
  const query = cleanVerseQuery(raw);
  if (!query) return { ok: true, poets: [] };
  const ip = await getClientIp();
  if (isKnownRefusal("search", ip)) return { ok: false, reason: "rate-limited" };
  const client = createPublicClient({ cached: false });
  const [allowed, poets] = await Promise.all([
    checkRateLimit(client, "search", ip),
    client.rpc("search_poets", { p_query: query, p_limit: limit }),
  ]);
  if (!allowed.allowed) return { ok: false, reason: "rate-limited" };
  if (poets.error) return { ok: false, reason: "error" };
  return { ok: true, poets: (poets.data ?? []) as FoundPoet[] };
}
