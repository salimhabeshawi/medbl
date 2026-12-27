import { NextResponse, type NextRequest } from "next/server";
import { canonicalHost, canonicalPath, isUnlocalizedPath } from "@/lib/canonical-url";
import { DEFAULT_LOCALE, isLocale } from "@/lib/locale";
import { updateSession } from "@/lib/supabase/middleware";

/**
 * Runs before every page:
 * 1. one address per page (host, case, internal prefix),
 * 2. an OAuth code that Supabase returned to / goes to the callback,
 * 3. the page variant for the interface language, from the NEXT_LOCALE cookie.
 *    The address never changes, and visitors without a cookie, such as
 *    crawlers, always get Amharic,
 * 4. the session refresh, only for visitors who have a session cookie.
 */
export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;

  const host = canonicalHost(
    request.headers.get("host") ?? "",
    process.env.NEXT_PUBLIC_SITE_URL,
    {
      enabled: process.env.CANONICAL_HOST_REDIRECT === "1",
      preview: process.env.VERCEL_ENV === "preview",
    },
  );
  const path = isUnlocalizedPath(pathname) ? null : canonicalPath(pathname);
  if (host || path) {
    const url = new URL(request.nextUrl.pathname + request.nextUrl.search, request.url);
    if (host) {
      url.host = host;
      url.port = new URL(process.env.NEXT_PUBLIC_SITE_URL!).port;
      url.protocol = new URL(process.env.NEXT_PUBLIC_SITE_URL!).protocol;
    }
    if (path) url.pathname = path;
    return NextResponse.redirect(url, 308);
  }

  // Proves to IndexNow that the pings come from this site.
  const indexNowKey = process.env.NEXT_PUBLIC_INDEXNOW_KEY;
  if (indexNowKey && pathname === `/${indexNowKey}.txt`) {
    return new NextResponse(indexNowKey, { headers: { "Content-Type": "text/plain" } });
  }

  if ((pathname === "/" || pathname === "/home") && searchParams.has("code")) {
    const callback = new URL("/auth/callback", request.url);
    callback.searchParams.set("code", searchParams.get("code")!);
    const next = searchParams.get("next");
    if (next) callback.searchParams.set("next", next);
    return NextResponse.redirect(callback);
  }

  let rewrite: URL | null = null;
  if (!isUnlocalizedPath(pathname)) {
    const cookie = request.cookies.get("NEXT_LOCALE")?.value;
    rewrite = request.nextUrl.clone();
    rewrite.pathname = `/${isLocale(cookie) ? cookie : DEFAULT_LOCALE}${pathname === "/" ? "" : pathname}`;
  }

  return updateSession(request, rewrite);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
