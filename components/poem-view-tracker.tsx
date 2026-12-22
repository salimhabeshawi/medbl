"use client";

import { useEffect, useRef } from "react";

/**
 * Counts a poem view once after client mount via POST /api/poems/[id]/view
 * (bot-filtered, cookie-deduped for 6h, and rate-limited).
 */
export function PoemViewTracker({ poemId }: { poemId: string }) {
  const fired = useRef(false);

  useEffect(() => {
    if (fired.current) return;
    fired.current = true;
    void fetch(`/api/poems/${encodeURIComponent(poemId)}/view`, {
      method: "POST",
      credentials: "same-origin",
      keepalive: true,
    }).catch(() => {
      // Soft metric — never disrupt reading.
    });
  }, [poemId]);

  return null;
}
