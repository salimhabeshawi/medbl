import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getServerEnv } from "@/lib/env";

/** Every cached public read carries this tag; see lib/public/revalidate.ts. */
export const PUBLIC_TAG = "public-content";
/** How long counters may lag. Content changes are pushed through the tag. */
export const PUBLIC_REVALIDATE_SECONDS = 600;

/**
 * Reads published content as an anonymous visitor. It never sees a cookie or a
 * session, so its answers are safe to share between readers and are cached.
 * Never use it for anything that depends on who is asking.
 */
export function createPublicClient({ cached = true }: { cached?: boolean } = {}) {
  const env = getServerEnv();
  return createClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      global: {
        fetch: (input, init) =>
          fetch(input, {
            ...init,
            // Searches are not cached: anyone could fill the cache with them.
            ...(cached
              ? { next: { revalidate: PUBLIC_REVALIDATE_SECONDS, tags: [PUBLIC_TAG] } }
              : { cache: "no-store" as const }),
          }),
      },
    },
  );
}

/**
 * The rows, or an exception. A failed read must never be cached as an empty
 * page: with an exception the last good copy stays in place.
 */
export function rowsOrThrow<T>(result: { data: unknown; error: { message: string } | null }): T[] {
  if (result.error) throw new Error(`Public read failed: ${result.error.message}`);
  return (result.data ?? []) as T[];
}
