import "server-only";
import { createHash } from "crypto";

export type SecurityEventType =
  | "auth_login_failed"
  | "auth_login_succeeded"
  | "auth_signup"
  | "auth_password_reset_requested"
  | "auth_captcha_failed"
  | "rate_limit_hit"
  | "role_changed"
  | "user_banned"
  | "user_unbanned"
  | "poem_deleted"
  | "account_deleted"
  | "server_error";

function hashId(value: string): string {
  return createHash("sha256").update(value).digest("hex").slice(0, 16);
}

/**
 * Structured server-side security & error logger.
 * Never logs raw emails, passwords, tokens, cookies, poem bodies, or raw user IDs.
 */
export function logSecurityEvent(
  event: SecurityEventType,
  meta: {
    actorId?: string | null;
    targetId?: string | null;
    route?: string;
    reason?: string;
    code?: string;
  } = {},
) {
  const payload = {
    level: event === "server_error" ? "error" : "info",
    ts: new Date().toISOString(),
    event,
    ...(meta.actorId ? { actorHash: hashId(meta.actorId) } : {}),
    ...(meta.targetId ? { targetHash: hashId(meta.targetId) } : {}),
    ...(meta.route ? { route: meta.route } : {}),
    ...(meta.reason ? { reason: meta.reason.slice(0, 120) } : {}),
    ...(meta.code ? { code: meta.code } : {}),
  };

  if (payload.level === "error") {
    console.error(JSON.stringify(payload));
  } else {
    console.info(JSON.stringify(payload));
  }
}
