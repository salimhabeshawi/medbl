/**
 * Redirects to the one address of a page. No "@/" value imports, so
 * `node --test` can load this file.
 */
const MIXED_CASE_ROUTES =
  /^\/(?:home|poems|poets|categories|browse|learn|search|terms|privacy|login|signup|favorites|profile|submit|my-submissions|moderate|saved|offline)(?:\/|$)/i;

/**
 * Host redirects are opt-in (CANONICAL_HOST_REDIRECT=1). While Vercel itself
 * redirects medbl.et to www.medbl.et, sending www back would loop forever.
 */
export function canonicalHost(
  host: string,
  siteUrl: string | undefined,
  env: { enabled: boolean; preview: boolean },
): string | null {
  if (!env.enabled || env.preview || !siteUrl) return null;
  const canonical = new URL(siteUrl).host;
  const bare = host.toLowerCase();
  if (bare === canonical) return null;
  const [name] = bare.split(":");
  return bare === `www.${canonical}` || name.endsWith(".vercel.app") ? canonical : null;
}

/** The lower-case, prefix-free path, or null when the path is already right. */
export function canonicalPath(pathname: string): string | null {
  let path = pathname;
  // /am and /en are internal; they must not become second addresses.
  const internal = /^\/(?:am|en)(\/.*)?$/.exec(path);
  if (internal) path = internal[1] ?? "/";
  if (MIXED_CASE_ROUTES.test(path)) {
    try {
      const decoded = decodeURIComponent(path);
      const lower = decoded.toLowerCase();
      if (lower !== decoded) path = encodeURI(lower);
    } catch {
      // Broken escapes: let the page answer 404.
    }
  }
  if (path.startsWith("//")) path = `/${path.replace(/^\/+/, "")}`;
  return path === pathname ? null : path;
}

/** Files and handlers that live outside the language segment. */
export function isUnlocalizedPath(pathname: string): boolean {
  return (
    /^\/(?:api|auth|og|sitemaps|_next|\.well-known)(?:\/|$)/.test(pathname) ||
    /^\/[\w.-]+\.(?:txt|xml|js|ico|webmanifest|png|svg)$/.test(pathname)
  );
}
