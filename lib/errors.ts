/**
 * Safe error mapping so internal SQL, Postgres, or Supabase details are never
 * exposed directly to users.
 */
export type AuthErrorInput = {
  code?: string;
  message?: string;
} | null | undefined;

export function mapAuthError(error: AuthErrorInput): string {
  const code = error?.code ?? "";
  const msg = error?.message ?? "";

  switch (code) {
    case "invalid_credentials":
      return "Email or password is incorrect.";
    case "email_not_confirmed":
      return "Please confirm your email address first — check your inbox for the confirmation link.";
    case "user_already_exists":
    case "email_exists":
      return "An account with this email already exists. Try logging in instead.";
    case "weak_password":
      return "That password is too weak — mix upper and lower case letters, a number, and a symbol.";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "Too many attempts. Please wait a moment and try again.";
    case "captcha_failed":
      return "Verification failed. Please complete the CAPTCHA and try again.";
    case "otp_expired":
    case "flow_state_expired":
      return "That link or code has expired. Please request a new one.";
    case "reauthentication_needed":
      return "For security, please sign out and sign back in first, then retry.";
    default:
      break;
  }

  if (/password should contain/i.test(msg)) {
    return "That password is too weak — mix upper and lower case letters, a number, and a symbol.";
  }
  if (/current password/i.test(msg)) {
    return "Your current password is incorrect.";
  }
  if (/reauthentication/i.test(msg)) {
    return "For security, please sign out and sign back in first, then retry.";
  }
  if (/nonce has expired|code.?has expired|otp.*(expired|invalid|not valid)/i.test(msg)) {
    return "That code or link is invalid or has expired. Please request a new one.";
  }
  const min = msg.match(/at least (\d+) characters/i)?.[1];
  if (min) {
    return `Password must be at least ${min} characters long.`;
  }
  if (/invalid login credentials/i.test(msg)) {
    return "Email or password is incorrect.";
  }
  if (/email not confirmed/i.test(msg)) {
    return "Please confirm your email address first — check your inbox for the confirmation link.";
  }
  if (/user already registered/i.test(msg)) {
    return "An account with this email already exists. Try logging in instead.";
  }
  if (/rate.?limit|too many requests/i.test(msg)) {
    return "Too many attempts. Please wait a moment and try again.";
  }
  return "Something went wrong. Please try again.";
}

export const SUSPENDED_MESSAGE =
  "Your account is currently suspended from performing this action.";

export function mapDbError(
  error: { code?: string; message?: string } | null | undefined,
  fallback = "Something went wrong. Please try again.",
): string {
  const msg = error?.message ?? "";
  if (error?.code === "23505") {
    return "That record already exists.";
  }
  if (error?.code === "23514") {
    return "Please check your input length and formatting and try again.";
  }
  if (error?.code === "P0001") {
    if (/pending submission limit/i.test(msg)) {
      return "You have reached the maximum of 10 pending submissions. Wait for review or cancel one first.";
    }
    if (/daily submission limit/i.test(msg)) {
      return "You have reached the daily submission limit (20 per 24 hours). Please try again later.";
    }
    if (/daily report limit/i.test(msg)) {
      return "You have reached the daily report limit (10 per 24 hours). Please try again later.";
    }
    if (/banned/i.test(msg)) {
      return SUSPENDED_MESSAGE;
    }
  }
  return fallback;
}
