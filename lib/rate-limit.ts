import "server-only";
import { createHash } from "crypto";
import { headers } from "next/headers";
import type { SupabaseClient } from "@supabase/supabase-js";

export type RateLimitRule = {
  /** Maximum number of allowed requests per window. */
  limit: number;
  /** Window duration in seconds. */
  windowSeconds: number;
};

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
};

/**
 * Centralized rate-limit policies for Medbl's auth, search, and write paths.
 *
 * Mobile networks put many people behind one address, so limits per address are wide.
 * Turnstile and the limits per email stop attacks on accounts. The database function
 * accepts at most 1,000 per window and windows of one day.
 */
export const RATE_LIMITS = {
  loginIp: { limit: 100, windowSeconds: 15 * 60 },
  loginEmail: { limit: 8, windowSeconds: 15 * 60 },
  signupIp: { limit: 60, windowSeconds: 60 * 60 },
  oauthCallbackIp: { limit: 150, windowSeconds: 5 * 60 },
  // One request per pause in typing, and many readers share one mobile address.
  search: { limit: 180, windowSeconds: 60 },
  toggleFavorite: { limit: 60, windowSeconds: 60 },
  submitPoem: { limit: 30, windowSeconds: 60 * 60 },
  editSubmission: { limit: 30, windowSeconds: 15 * 60 },
  cancelSubmission: { limit: 20, windowSeconds: 15 * 60 },
  reportPoem: { limit: 10, windowSeconds: 60 * 60 },
  cancelReport: { limit: 20, windowSeconds: 15 * 60 },
  profileUpdate: { limit: 10, windowSeconds: 60 * 60 },
  accountChange: { limit: 5, windowSeconds: 60 * 60 },
  moderationAction: { limit: 60, windowSeconds: 60 },
  adminSearch: { limit: 120, windowSeconds: 60 },
  viewIncrement: { limit: 1000, windowSeconds: 60 * 60 },
  passwordReset: { limit: 30, windowSeconds: 60 * 60 },
  passwordResetEmail: { limit: 5, windowSeconds: 60 * 60 },
  // Supabase sends one email a minute to an address, and says nothing about the others.
  passwordResetPause: { limit: 1, windowSeconds: 65 },
  // For the whole site: Resend's free plan sends 100 emails a day, and confirmations
  // and password resets need them more.
  signInEmail: { limit: 30, windowSeconds: 24 * 60 * 60 },
  accountExport: { limit: 5, windowSeconds: 60 * 60 },
  accountDelete: { limit: 3, windowSeconds: 60 * 60 },
} as const satisfies Record<string, RateLimitRule>;

export type RateLimitName = keyof typeof RATE_LIMITS;

// Bounded in-memory fallback used only if the Postgres RPC is unavailable
// (for example, before applying the migration or during a transient DB error).
const MAX_MEMORY_BUCKETS = 5_000;
const memoryBuckets = new Map<string, { count: number; expiresAt: number }>();

function checkMemoryRateLimit(
  bucketKey: string,
  rule: RateLimitRule,
): RateLimitResult {
  const now = Date.now();
  const existing = memoryBuckets.get(bucketKey);

  if (!existing || existing.expiresAt <= now) {
    if (memoryBuckets.size >= MAX_MEMORY_BUCKETS) {
      for (const [key, entry] of memoryBuckets) {
        if (entry.expiresAt <= now) memoryBuckets.delete(key);
        if (memoryBuckets.size < MAX_MEMORY_BUCKETS) break;
      }
      if (memoryBuckets.size >= MAX_MEMORY_BUCKETS) {
        const oldestKey = memoryBuckets.keys().next().value;
        if (oldestKey) memoryBuckets.delete(oldestKey);
      }
    }
    memoryBuckets.set(bucketKey, {
      count: 1,
      expiresAt: now + rule.windowSeconds * 1000,
    });
    return {
      allowed: true,
      remaining: Math.max(rule.limit - 1, 0),
      retryAfterSeconds: rule.windowSeconds,
    };
  }

  existing.count = Math.min(existing.count + 1, rule.limit + 1);
  return {
    allowed: existing.count <= rule.limit,
    remaining: Math.max(rule.limit - existing.count, 0),
    retryAfterSeconds: Math.max(
      Math.ceil((existing.expiresAt - now) / 1000),
      1,
    ),
  };
}

// Refusals are remembered, so a caller over the limit costs no more queries.
const refusedUntil = new Map<string, number>();

/** For reads that run next to their rate-limit check instead of after it. */
export function isKnownRefusal(name: RateLimitName, identifier: string): boolean {
  const key = bucketKeyOf(name, identifier);
  const until = refusedUntil.get(key);
  if (until === undefined) return false;
  if (until > Date.now()) return true;
  refusedUntil.delete(key);
  return false;
}

function rememberRefusal(bucketKey: string, retryAfterSeconds: number) {
  if (refusedUntil.size >= MAX_MEMORY_BUCKETS) {
    const oldest = refusedUntil.keys().next().value;
    if (oldest) refusedUntil.delete(oldest);
  }
  refusedUntil.set(bucketKey, Date.now() + retryAfterSeconds * 1000);
}

function bucketKeyOf(name: RateLimitName, identifier: string): string {
  return `${name}:${hashIdentifier(identifier.trim().toLowerCase())}`;
}

function hashIdentifier(value: string): string {
  return createHash("sha256").update(value).digest("hex").slice(0, 32);
}

/**
 * Extracts the caller's IP address from standard Vercel / reverse-proxy headers.
 */
export async function getClientIp(): Promise<string> {
  const headerStore = await headers();
  const forwarded =
    headerStore.get("x-vercel-forwarded-for") ??
    headerStore.get("x-forwarded-for") ??
    headerStore.get("x-real-ip");
  const firstIp = forwarded?.split(",")[0]?.trim();
  return firstIp || "unknown";
}

/**
 * Checks and consumes one token from the named rate-limit bucket.
 *
 * Raw identifiers (IPs, emails, user IDs) are SHA-256 hashed before storage
 * so no PII or network addresses are written to the database.
 */
export async function checkRateLimit(
  supabase: SupabaseClient,
  name: RateLimitName,
  identifier: string,
): Promise<RateLimitResult> {
  const rule = RATE_LIMITS[name];
  const bucketKey = bucketKeyOf(name, identifier);

  try {
    const { data, error } = await supabase.rpc("check_rate_limit", {
      p_bucket_key: bucketKey,
      p_limit: rule.limit,
      p_window_seconds: rule.windowSeconds,
    });

    const row = Array.isArray(data) ? data[0] : data;
    if (error || !row) {
      return checkMemoryRateLimit(bucketKey, rule);
    }

    const result = {
      allowed: Boolean(row.allowed),
      remaining: Number(row.remaining ?? 0),
      retryAfterSeconds: Math.max(Number(row.retry_after_seconds ?? 1), 1),
    };
    if (!result.allowed) rememberRefusal(bucketKey, result.retryAfterSeconds);
    return result;
  } catch {
    return checkMemoryRateLimit(bucketKey, rule);
  }
}
