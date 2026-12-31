import "server-only";
import { after } from "next/server";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { getServerEnv, getSiteUrl } from "@/lib/env";
import { logSecurityEvent } from "@/lib/logger";
import { justJoined } from "@/lib/new-account";
import { checkRateLimit } from "@/lib/rate-limit";
import type { SupabaseClient } from "@supabase/supabase-js";

const FROM = "Medbl <no-reply@medbl.et>";
const REPLY_TO = "contact@medbl.et";
const SEND_TIMEOUT_MS = 10_000;

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

type AccountEmail = "SignInEmail" | "PasswordEmail";

async function buildEmail(kind: AccountEmail, happenedAt: Date) {
  const [t, format, locale] = await Promise.all([
    getTranslations(kind),
    getFormatter(),
    getLocale(),
  ]);
  const time = format.dateTime(happenedAt, {
    dateStyle: "long",
    timeStyle: "long",
  });
  const resetUrl = `${getSiteUrl()}/forgot-password`;
  const intro = t("intro", { time });

  // Email clients ignore stylesheets and CSS variables, so the design-system
  // colors have to be written inline here.
  const html = `<!DOCTYPE html>
<html lang="${locale}">
<body style="margin:0;padding:24px;background:#FBF3E6;color:#2E2018;font-family:'Noto Sans Ethiopic',Inter,Arial,sans-serif;font-size:16px;line-height:1.6">
<div style="max-width:480px;margin:0 auto">
<h1 style="font-size:22px;margin:0 0 16px">${escapeHtml(t("heading"))}</h1>
<p>${escapeHtml(intro)}</p>
<p>${escapeHtml(t("wasYou"))}</p>
<p>${escapeHtml(t("notYou"))}</p>
<p><a href="${escapeHtml(resetUrl)}" style="color:#B5651D">${escapeHtml(t("resetLink"))}</a></p>
</div>
</body>
</html>`;

  const text = [
    t("heading"),
    intro,
    t("wasYou"),
    t("notYou"),
    `${t("resetLink")}: ${resetUrl}`,
  ].join("\n\n");

  return { subject: t("subject"), html, text };
}

type Recipient =
  | { id: string; email?: string; email_confirmed_at?: string; created_at?: string }
  | null
  | undefined;

/**
 * Emails the account owner that a sign-in just happened. Call only after
 * Supabase has confirmed the sign-in, from a server action or route handler. Someone who
 * joined minutes ago gets none, and the site sends only as many a day as `signInEmail`
 * allows, so that confirmations always find room in the daily quota.
 */
export function sendSignInEmail(supabase: SupabaseClient, user: Recipient) {
  if (!user || justJoined(user)) return;
  send("SignInEmail", "sign-in-email", user, async () =>
    (await checkRateLimit(supabase, "signInEmail", "site")).allowed,
  );
}

/** The same for a new password. Call only after Supabase has accepted it. */
export function sendPasswordChangedEmail(user: Recipient) {
  send("PasswordEmail", "password-email", user);
}

/**
 * Runs after the response and never throws: a mail problem must not delay or
 * break signing in. Does nothing when RESEND_API_KEY is unset. The email holds
 * no IP address or device details.
 */
function send(
  kind: AccountEmail,
  route: string,
  user: Recipient,
  mayStillSend?: () => Promise<boolean>,
) {
  const to = user?.email;
  if (!to) return;
  const happenedAt = new Date();

  after(async () => {
    try {
      const apiKey = getServerEnv().RESEND_API_KEY;
      if (!apiKey) return;
      if (mayStillSend && !(await mayStillSend())) return;

      const email = await buildEmail(kind, happenedAt);
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: FROM,
          to: [to],
          reply_to: REPLY_TO,
          ...email,
        }),
        signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
      });
      if (!response.ok) {
        logSecurityEvent("server_error", {
          actorId: user.id,
          route,
          code: String(response.status),
        });
      }
    } catch (error) {
      logSecurityEvent("server_error", {
        actorId: user.id,
        route,
        reason: error instanceof Error ? error.name : "unknown",
      });
    }
  });
}
