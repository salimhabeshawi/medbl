import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  checkRateLimit,
  formatRateLimitMessage,
  getClientIp,
} from "@/lib/rate-limit";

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

  const supabase = await createClient();
  const ip = await getClientIp();
  const limit = await checkRateLimit(supabase, "oauthCallbackIp", ip);
  if (!limit.allowed) {
    const response = errorRedirect(
      origin,
      formatRateLimitMessage(limit.retryAfterSeconds),
    );
    response.headers.set("Retry-After", String(limit.retryAfterSeconds));
    return response;
  }

  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return errorRedirect(
      origin,
      "Sign-in failed. Please try again.",
    );
  }

  const target = internalPath(next) ?? "/home";
  return NextResponse.redirect(`${origin}${target}`);
}
