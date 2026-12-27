import "server-only";
import { z } from "zod";

const optionalUrl = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  z.string().url().optional(),
);

const optionalString = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  z.string().min(1).optional(),
);

const serverEnvSchema = z
  .object({
    NEXT_PUBLIC_SUPABASE_URL: z
      .string()
      .url("NEXT_PUBLIC_SUPABASE_URL must be a valid URL"),
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z
      .string()
      .min(1, "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is required")
      .refine(
        (key) => !key.startsWith("sb_secret_"),
        "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY must NEVER be a secret key",
      ),
    NEXT_PUBLIC_SITE_URL: optionalUrl,
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: optionalString,
    UPSTASH_REDIS_REST_URL: optionalUrl,
    UPSTASH_REDIS_REST_TOKEN: optionalString,
    RESEND_API_KEY: optionalString,
    NEXT_PUBLIC_SENTRY_DSN: optionalUrl,
    /** Search Console ownership tag. Not needed with DNS verification. */
    NEXT_PUBLIC_GSC_VERIFICATION: optionalString,
    /** 8 to 128 letters, digits, or dashes. Unset = no IndexNow pings. */
    NEXT_PUBLIC_INDEXNOW_KEY: z.preprocess(
      (value) => (value === "" ? undefined : value),
      z.string().regex(/^[A-Za-z0-9-]{8,128}$/).optional(),
    ),
    INDEXNOW_ENDPOINT: optionalUrl,
    /** "1" sends www and *.vercel.app to the canonical host. See docs/seo-playbook.md first. */
    CANONICAL_HOST_REDIRECT: optionalString,
    SENTRY_AUTH_TOKEN: optionalString,
    SENTRY_ORG: optionalString,
    SENTRY_PROJECT: optionalString,
  })
  .superRefine((env, ctx) => {
    // Reject mismatched Upstash config (half-configured Redis silently hides errors).
    if (Boolean(env.UPSTASH_REDIS_REST_URL) !== Boolean(env.UPSTASH_REDIS_REST_TOKEN)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          "UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN must both be set or both be omitted",
      });
    }
  });

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cachedEnv: ServerEnv | null = null;

/**
 * Validated server-side environment variables.
 * Fails loudly when a required variable is missing or malformed.
 */
export function getServerEnv(): ServerEnv {
  if (cachedEnv) return cachedEnv;
  const parsed = serverEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join(".") || "env"}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid server environment configuration: ${details}`);
  }
  cachedEnv = parsed.data;
  return cachedEnv;
}

/**
 * Canonical public site origin with no trailing slash.
 */
export function getSiteUrl(): string {
  const env = getServerEnv();
  const raw = env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  return raw.replace(/\/+$/, "");
}
