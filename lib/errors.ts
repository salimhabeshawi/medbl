import type { ActionError } from "@/lib/action-errors";

/**
 * Turns errors of Supabase Auth and Postgres into codes for the reader, so internal
 * details are never shown.
 */
export type AuthErrorInput = {
  code?: string;
  message?: string;
} | null | undefined;

const AUTH_CODES: Record<string, ActionError> = {
  invalid_credentials: "credentials",
  email_not_confirmed: "confirmFirst",
  user_already_exists: "accountExists",
  email_exists: "accountExists",
  weak_password: "weakPassword",
  same_password: "samePassword",
  over_email_send_rate_limit: "rateMinutes:1",
  over_request_rate_limit: "rateMinutes:1",
  captcha_failed: "captcha",
  otp_expired: "linkExpired",
  flow_state_expired: "linkExpired",
  reauthentication_needed: "signInAgain",
  email_address_invalid: "emailInvalid",
};

const AUTH_MESSAGES: [RegExp, ActionError][] = [
  [/password should contain/i, "weakPassword"],
  [/current password/i, "currentPasswordWrong"],
  [/reauthentication/i, "signInAgain"],
  [/nonce has expired|code.?has expired|otp.*(expired|invalid|not valid)/i, "linkExpired"],
  [/invalid login credentials/i, "credentials"],
  [/email not confirmed/i, "confirmFirst"],
  [/user already registered/i, "accountExists"],
  [/rate.?limit|too many requests/i, "rateMinutes:1"],
];

export function mapAuthError(error: AuthErrorInput): ActionError {
  const message = error?.message ?? "";
  // GoTrue reports a short password as "weak"; the length helps more.
  const shortest = message.match(/at least (\d+) characters/i)?.[1];
  if (shortest) return `passwordShort:${Number(shortest)}`;
  return (
    AUTH_CODES[error?.code ?? ""] ??
    AUTH_MESSAGES.find(([pattern]) => pattern.test(message))?.[1] ??
    "failed"
  );
}

export function mapDbError(
  error: { code?: string; message?: string } | null | undefined,
  fallback: ActionError = "failed",
): ActionError {
  const message = error?.message ?? "";
  if (error?.code === "23505") return "exists";
  if (error?.code === "23514") return "checkInput";
  if (error?.code === "P0001") {
    if (/pending submission limit/i.test(message)) return "pendingLimit";
    if (/daily submission limit/i.test(message)) return "dailyLimit";
    if (/daily report limit/i.test(message)) return "reportLimit";
  }
  return fallback;
}
