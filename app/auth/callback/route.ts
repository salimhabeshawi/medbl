import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { rateLimitError, type ActionError } from "@/lib/action-errors";
import { isRecovering, startRecovery } from "@/lib/recovery";
import { safeRedirectPath } from "@/lib/safe-redirect";
import { sendSignInEmail } from "@/lib/account-emails";
import {
  checkRateLimit,
  getClientIp,
} from "@/lib/rate-limit";

const errorRedirect = (origin: string, error: ActionError, page = "/login") =>
  NextResponse.redirect(`${origin}${page}?error=${encodeURIComponent(error)}`);

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = searchParams.get("next");
  const isReset = next?.startsWith("/reset-password");

  if (!code || code.length > 512) {
    // Supabase says so when an emailed link is too old or was opened before.
    return errorRedirect(
      origin,
      searchParams.get("error_code") === "otp_expired" ? "linkExpired" : "signInIncomplete",
      isReset ? "/forgot-password" : "/login",
    );
  }

  const supabase = await createClient();
  const ip = await getClientIp();
  const limit = await checkRateLimit(supabase, "oauthCallbackIp", ip);
  if (!limit.allowed) {
    const response = errorRedirect(
      origin,
      rateLimitError(limit.retryAfterSeconds),
    );
    response.headers.set("Retry-After", String(limit.retryAfterSeconds));
    return response;
  }

  const { data, error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    // The same link opened twice, before the new password was chosen.
    if (isReset && (await isRecovering(request, supabase))) {
      return NextResponse.redirect(`${origin}/reset-password`);
    }
    // An emailed link only signs in the browser that asked for it. Elsewhere, such as
    // in the installed app, the address is confirmed all the same.
    const elsewhere = ["pkce_code_verifier_not_found", "bad_code_verifier"].includes(error.code ?? "");
    if (!elsewhere) return errorRedirect(origin, "linkExpired", isReset ? "/forgot-password" : "/login");
    return isReset
      ? errorRedirect(origin, "resetElsewhere", "/forgot-password")
      : errorRedirect(origin, "confirmElsewhere");
  }

  // Whoever opened a reset link was just in the inbox, and gets an email about the new
  // password instead.
  const isRecovery = (data as { redirectType?: string | null }).redirectType === "recovery";
  if (!isRecovery) sendSignInEmail(supabase, data.user);

  const target = safeRedirectPath(next, "/home");
  const response = NextResponse.redirect(`${origin}${target}`);
  return isRecovery ? startRecovery(response, data.user.id) : response;
}
