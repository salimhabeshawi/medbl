import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";

// Only allow same-app relative paths as redirect targets.
function internalPath(value: string | null): string | null {
  if (!value) return null;
  if (!value.startsWith("/") || value.startsWith("//")) return null;
  return value;
}

const errorRedirect = (origin: string, message: string) =>
  NextResponse.redirect(
    `${origin}/login?error=${encodeURIComponent(message)}`,
  );

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = searchParams.get("next");

  if (!code) {
    return errorRedirect(
      origin,
      "Sign-in was not completed. Please try again.",
    );
  }

  const target = internalPath(next) ?? "/";
  const response = NextResponse.redirect(`${origin}${target}`);
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
          Object.entries(headers).forEach(([key, value]) =>
            response.headers.set(key, value),
          );
        },
      },
    },
  );
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    response.headers.set(
      "Location",
      `${origin}/login?error=${
        encodeURIComponent("Sign-in failed. Please try again.")
      }`,
    );
  }

  return response;
}
