import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";
import { getServerEnv } from "@/lib/env";

/** `rewrite` is the internal address of the page, when it differs. */
export async function updateSession(request: NextRequest, rewrite: URL | null) {
  const respond = () =>
    rewrite ? NextResponse.rewrite(rewrite, { request }) : NextResponse.next({ request });
  let supabaseResponse = respond();

  // Guests and crawlers have no session to verify or refresh.
  if (!request.cookies.getAll().some(({ name }) => /^sb-.+-auth-token/.test(name))) {
    return supabaseResponse;
  }
  const env = getServerEnv();

  const supabase = createServerClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = respond();
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
          Object.entries(headers).forEach(([key, value]) =>
            supabaseResponse.headers.set(key, value),
          );
        },
      },
    },
  );

  // Keep this check here so refreshes are written to the response before
  // the request reaches a Server Component.
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;

  const pathname = request.nextUrl.pathname;
  if (
    claims?.sub &&
    (pathname === "/" ||
      pathname.startsWith("/login") ||
      pathname.startsWith("/signup"))
  ) {
    // signed-in users go straight to app home instead of guest-only routes
    const url = request.nextUrl.clone();
    url.pathname = "/home";
    const redirectResponse = NextResponse.redirect(url);

    for (const cookie of supabaseResponse.cookies.getAll()) {
      redirectResponse.cookies.set(cookie);
    }

    for (const header of ["cache-control", "expires", "pragma"]) {
      const value = supabaseResponse.headers.get(header);
      if (value) redirectResponse.headers.set(header, value);
    }

    return redirectResponse;
  }

  return supabaseResponse;
}
