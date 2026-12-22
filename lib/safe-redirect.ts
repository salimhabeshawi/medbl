/**
 * Validates that a redirect/next target is strictly a safe same-site relative
 * path starting with a single "/". Rejects protocol-relative URLs ("//evil"),
 * backslash tricks ("/\\evil"), scheme URLs ("javascript:", "https:"), control
 * characters, and encoded variants ("/%2f", "/%5c").
 */
export function safeRedirectPath(
  input: string | null | undefined,
  fallback = "/home",
): string {
  if (!input || typeof input !== "string") return fallback;

  const trimmed = input.trim();
  if (!trimmed.startsWith("/")) return fallback;

  // Reject control chars, newlines, CR, or backslashes anywhere before decoding.
  if (/[\x00-\x1f\x7f\\]/.test(trimmed)) return fallback;

  // Reject protocol-relative paths immediately.
  if (trimmed.startsWith("//")) return fallback;

  // Decode up to 2 passes to catch double-encoded bypasses like "/%252f".
  let decoded = trimmed;
  for (let i = 0; i < 2; i++) {
    try {
      const next = decodeURIComponent(decoded);
      if (next === decoded) break;
      decoded = next;
    } catch {
      return fallback;
    }
    if (
      !decoded.startsWith("/") ||
      decoded.startsWith("//") ||
      /[\x00-\x1f\x7f\\]/.test(decoded)
    ) {
      return fallback;
    }
  }

  // Final defense-in-depth: parse against a synthetic origin and verify origin
  // matches exactly.
  try {
    const base = "https://medbl.internal";
    const resolved = new URL(trimmed, base);
    if (resolved.origin !== base) return fallback;
    return `${resolved.pathname}${resolved.search}${resolved.hash}`;
  } catch {
    return fallback;
  }
}
