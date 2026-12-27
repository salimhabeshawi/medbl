import assert from "node:assert/strict";
import { test } from "node:test";
import { RecentCache, suggestUrl } from "../lib/suggestions.ts";

test("one search has one address, however it was spaced", () => {
  const plain = suggestUrl({ query: "ሰላም ለዓለም" });
  assert.equal(suggestUrl({ query: "  ሰላም   ለዓለም " }), plain);
  assert.equal(new URLSearchParams(plain.split("?")[1]).get("q"), "ሰላም ለዓለም");
  // Pasted verse is matched line by line, so its line breaks stay.
  assert.match(suggestUrl({ query: "ሀ\nለ" }), /%0A/);
});

test("search addresses carry only what was chosen, safely encoded", () => {
  assert.equal(suggestUrl({ query: "a&kind=x" }), "/api/suggest?q=a%26kind%3Dx&limit=6");
  assert.equal(
    suggestUrl({ query: "", category: "c1", limit: 20 }),
    "/api/suggest?category=c1&limit=20",
  );
  assert.equal(suggestUrl({ query: "ab", kind: "poets", limit: 8 }), "/api/suggest?q=ab&kind=poets&limit=8");
});

test("answers are kept briefly, and the least recently used goes first", () => {
  const cache = new RecentCache(2, 100);
  cache.set("a", 1, 0);
  cache.set("b", 2, 0);
  assert.equal(cache.get("a", 50), 1);
  cache.set("c", 3, 50);
  assert.equal(cache.get("b", 50), undefined);
  assert.equal(cache.get("a", 99), 1);
  assert.equal(cache.get("a", 100), undefined);
});
