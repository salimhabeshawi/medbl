import type messages from "@/messages/en.json";

/**
 * Server actions answer with a code, never a sentence: the text is in the "ActionErrors"
 * messages, in the reader's language. A number can follow, as in "titleLong:200".
 * Types only, so `node --test` can load this file.
 */
export type ErrorCode = Extract<keyof (typeof messages)["ActionErrors"], string>;
export type ActionError = ErrorCode | `${ErrorCode}:${number}`;

const SHAPE = /^([a-z][A-Za-z]{2,40})(?::(\d{1,6}))?$/;

/** Splits a code from its number. Null for anything else, such as a sentence. */
export function splitError(raw: string | null | undefined): { code: string; count: number } | null {
  const match = raw ? SHAPE.exec(raw) : null;
  return match ? { code: match[1], count: Number(match[2] ?? 0) } : null;
}

/** The first problem a schema found. Zod's own English messages become the fallback. */
export function firstIssue(
  error: { issues: { message: string }[] },
  fallback: ActionError = "checkInput",
): ActionError {
  const message = error.issues[0]?.message;
  return splitError(message) ? (message as ActionError) : fallback;
}

export function rateLimitError(retryAfterSeconds: number): ActionError {
  return retryAfterSeconds < 60
    ? `rateSeconds:${Math.ceil(retryAfterSeconds)}`
    : `rateMinutes:${Math.ceil(retryAfterSeconds / 60)}`;
}
