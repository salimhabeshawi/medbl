"use client";

import { useEffect, useState } from "react";
import { RecentCache, type Suggestions } from "@/lib/suggestions";

export type SuggestionError = "error" | "tooMany";
type Answer = { url: string; found?: Suggestions; error?: SuggestionError };

/** Long enough to skip most letters of a word, too short to notice. */
const DELAY = 150;

// Shared by all search boxes: going back a letter answers at once.
const recent = new RecentCache<Suggestions>(60, 60_000);

/**
 * Answers for a /api/suggest address, or nothing when it is null. A new address
 * cancels the request before it. `found` keeps the last answer while the next
 * one loads, so the list does not flicker; `searching` tells them apart.
 */
export function useSuggestions(url: string | null): {
  found?: Suggestions;
  error?: SuggestionError;
  searching: boolean;
} {
  const [answer, setAnswer] = useState<Answer | null>(null);

  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    const known = recent.get(url);
    const timer = window.setTimeout(
      async () => {
        if (known) {
          setAnswer({ url, found: known });
          return;
        }
        try {
          const response = await fetch(url, { signal: controller.signal });
          if (!response.ok) {
            setAnswer({ url, error: response.status === 429 ? "tooMany" : "error" });
            return;
          }
          const found = (await response.json()) as Suggestions;
          recent.set(url, found);
          setAnswer({ url, found });
        } catch {
          if (!controller.signal.aborted) setAnswer({ url, error: "error" });
        }
      },
      known ? 0 : DELAY,
    );
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [url]);

  if (!url) return { searching: false };
  return {
    found: answer?.found,
    error: answer?.url === url ? answer.error : undefined,
    searching: answer?.url !== url,
  };
}
