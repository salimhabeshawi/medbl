import { NextResponse, type NextRequest } from "next/server";
import { sendSignInEmail } from "@/lib/account-emails";
import { rateLimitError, type ActionError } from "@/lib/action-errors";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { isRecovering, startRecovery } from "@/lib/recovery";
import { createClient } from "@/lib/supabase/server";

/** Some mail programs look at links before people do. That must not use them up. */
export const HEAD = () => new Response(null);

/**
 * Opens the links in our emails (supabase/templates). Unlike /auth/callback they work in
 * every browser: people ask in one app and read their mail in another.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash") ?? "";
  const isReset = searchParams.get("type") === "recovery";
  const refuse = (error: ActionError) =>
    NextResponse.redirect(
      `${origin}${isReset ? "/forgot-password" : "/login"}?error=${encodeURIComponent(error)}`,
    );

  const supabase = await createClient();
  const limit = await checkRateLimit(supabase, "oauthCallbackIp", await getClientIp());
  if (!limit.allowed) return refuse(rateLimitError(limit.retryAfterSeconds));

  const { data, error } =
    tokenHash && tokenHash.length <= 512
      ? await supabase.auth.verifyOtp({ type: isReset ? "recovery" : "email", token_hash: tokenHash })
      : { data: { user: null }, error: null };

  if (error || !data.user) {
    // The same link opened twice, before the new password was chosen.
    if (isReset && (await isRecovering(request, supabase))) {
      return NextResponse.redirect(`${origin}/reset-password`);
    }
    return refuse(isReset ? "linkExpired" : "confirmElsewhere");
  }

  if (isReset) {
    return startRecovery(NextResponse.redirect(`${origin}/reset-password`), data.user.id);
  }
  sendSignInEmail(supabase, data.user);
  return NextResponse.redirect(`${origin}/home`);
}
