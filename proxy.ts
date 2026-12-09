import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

const CANONICAL_ORIGIN = "https://www.medbl.et";
const ALIAS_HOSTS = new Set(["medbl.et", "medbl.vercel.app"]);

// Cookie-based locale detection: the NEXT_LOCALE cookie is read in
// i18n/request.ts on every server-render. No next-intl routing middleware
// is needed here — the withNextIntl plugin in next.config.ts wires up
// getRequestConfig automatically. The proxy also canonicalizes public
// aliases before refreshing the Supabase auth session.
export async function proxy(request: NextRequest) {
  const requestHost =
    request.headers.get("x-forwarded-host") ??
    request.headers.get("host") ??
    request.nextUrl.host;
  const hostname = requestHost.split(",")[0].trim().replace(/:\d+$/, "")
    .toLowerCase();

  if (ALIAS_HOSTS.has(hostname)) {
    const url = new URL(
      request.nextUrl.pathname + request.nextUrl.search,
      CANONICAL_ORIGIN,
    );
    return NextResponse.redirect(url, 308);
  }

  return updateSession(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
