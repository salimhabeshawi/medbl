/** What /api/suggest answers, shared by the server and every search box. */
export type SuggestedPoem = {
  href: string;
  title: string;
  poet: string;
  snippet: { t: string; h: boolean }[];
};
export type SuggestedPoet = { id: string; href: string; nameAm: string; nameEn: string | null };
export type SuggestedCategory = { href: string; nameAm: string | null; nameEn: string | null };
export type Suggestions = {
  poems: SuggestedPoem[];
  poets: SuggestedPoet[];
  categories: SuggestedCategory[];
};

/** The poet a poem is attributed to in the submission form. */
export type PoetResult = { id: string; name_am: string; name_en: string | null };

/** A small cache that forgets what was used longest ago. */
export class RecentCache<T> {
  #entries = new Map<string, { value: T; until: number }>();

  #size: number;
  #lifetime: number;

  constructor(size: number, lifetimeMs: number) {
    this.#size = size;
    this.#lifetime = lifetimeMs;
  }

  get(key: string, now = Date.now()): T | undefined {
    const entry = this.#entries.get(key);
    if (!entry) return undefined;
    this.#entries.delete(key);
    if (entry.until <= now) return undefined;
    this.#entries.set(key, entry);
    return entry.value;
  }

  set(key: string, value: T, now = Date.now()) {
    this.#entries.delete(key);
    this.#entries.set(key, { value, until: now + this.#lifetime });
    if (this.#entries.size > this.#size) {
      this.#entries.delete(this.#entries.keys().next().value!);
    }
  }
}

/** The address of a search, the same for the same words however they were spaced. */
export function suggestUrl({
  query,
  kind = "all",
  category = "",
  limit = 6,
}: {
  query: string;
  kind?: "all" | "poets";
  category?: string;
  limit?: number;
}): string {
  const params = new URLSearchParams();
  const words = query.normalize("NFC").replace(/[^\S\n]+/g, " ").trim();
  if (words) params.set("q", words);
  if (kind !== "all") params.set("kind", kind);
  if (category) params.set("category", category);
  params.set("limit", String(limit));
  return `/api/suggest?${params}`;
}
