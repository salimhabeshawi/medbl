import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safeRedirectPath } from "@/lib/safe-redirect";
import { sendSignInEmail } from "@/lib/sign-in-email";
import {
  checkRateLimit,
  formatRateLimitMessage,
  getClientIp,
} from "@/lib/rate-limit";

const errorRedirect = (origin: string, message: string) =>
  NextResponse.redirect(
    `${origin}/login?error=${encodeURIComponent(message)}`,
  );

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = searchParams.get("next");

  if (!code || code.length > 512) {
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

  const { data, error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return errorRedirect(
      origin,
      "Sign-in failed or the link has expired. Please try again.",
    );
  }

  // Every code exchanged here signs the user in: Google, and the links in
  // confirmation and password-reset emails.
  sendSignInEmail(data.user);

  const target = safeRedirectPath(next, "/home");
  return NextResponse.redirect(`${origin}${target}`);
}
