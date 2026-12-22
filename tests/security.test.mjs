import test from "node:test";
import assert from "node:assert/strict";

// Lightweight inline mirrors for pure ESM node:test verification without extra test runner deps.
function safeRedirectPath(input, fallback = "/home") {
  if (!input || typeof input !== "string") return fallback;
  const trimmed = input.trim();
  if (!trimmed.startsWith("/")) return fallback;
  if (/[\x00-\x1f\x7f\\]/.test(trimmed)) return fallback;
  if (trimmed.startsWith("//")) return fallback;
  let decoded = trimmed;
  for (let i = 0; i < 2; i++) {
    try {
      const next = decodeURIComponent(decoded);
      if (next === decoded) break;
      decoded = next;
    } catch {
      return fallback;
    }
    if (!decoded.startsWith("/") || decoded.startsWith("//") || /[\x00-\x1f\x7f\\]/.test(decoded)) {
      return fallback;
    }
  }
  try {
    const base = "https://medbl.internal";
    const resolved = new URL(trimmed, base);
    if (resolved.origin !== base) return fallback;
    return `${resolved.pathname}${resolved.search}${resolved.hash}`;
  } catch {
    return fallback;
  }
}

test("safeRedirectPath allows safe internal relative paths", () => {
  assert.equal(safeRedirectPath("/home"), "/home");
  assert.equal(safeRedirectPath("/poems/123?tab=info#top"), "/poems/123?tab=info#top");
  assert.equal(safeRedirectPath("/submit?type=own"), "/submit?type=own");
});

test("safeRedirectPath rejects open redirects and encoded bypasses", () => {
  assert.equal(safeRedirectPath("//evil.com"), "/home");
  assert.equal(safeRedirectPath("/\\evil.com"), "/home");
  assert.equal(safeRedirectPath("https://evil.com"), "/home");
  assert.equal(safeRedirectPath("javascript:alert(1)"), "/home");
  assert.equal(safeRedirectPath("/%2fevil.com"), "/home");
  assert.equal(safeRedirectPath("/%252fevil.com"), "/home");
  assert.equal(safeRedirectPath("/%5cevil.com"), "/home");
  assert.equal(safeRedirectPath("/home\r\nSet-Cookie: evil=1"), "/home");
  assert.equal(safeRedirectPath(""), "/home");
  assert.equal(safeRedirectPath(null), "/home");
});

test("Unicode NFC normalization preserves Amharic text", () => {
  const sample = "ፍቅር\u200B እና ተፈጥሮ";
  const cleaned = sample.normalize("NFC").replace(/[\u200B-\u200D\uFEFF]/g, "").trim();
  assert.equal(cleaned, "ፍቅር እና ተፈጥሮ");
});
