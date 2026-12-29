import { z } from "zod";
import { LIMITS } from "@/lib/limits";

// Zero-width characters and ASCII control chars (excluding \n, \r, \t for bodies).
const ZERO_WIDTH_RE = /[\u200B-\u200D\uFEFF]/g;
const CTRL_SINGLE_LINE_RE = /[\x00-\x1F\x7F]/g;
const CTRL_MULTI_LINE_RE = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g;

// Messages are error codes: see lib/action-errors.ts.

/**
 * Normalizes user text to Unicode NFC, strips zero-width and control characters.
 * Preserves newlines/tabs when `multiline` is true (e.g., poem bodies, bios).
 */
export function normalizeText(raw: string, multiline = false): string {
  const normalized = raw.normalize("NFC").replace(ZERO_WIDTH_RE, "");
  const cleaned = multiline
    ? normalized.replace(/\r\n?/g, "\n").replace(CTRL_MULTI_LINE_RE, "")
    : normalized.replace(CTRL_SINGLE_LINE_RE, "");
  return cleaned.trim();
}

export function normalizeLineText(raw: string): string {
  return normalizeText(raw, false);
}

export function normalizePoemBody(raw: string): string {
  return normalizeText(raw, true);
}

export function parseAndNormalizeTags(raw: string): string[] | null {
  const cleaned = normalizeLineText(raw);
  if (!cleaned) return null;
  const unique = [
    ...new Set(
      cleaned
        .split(/\s+/)
        // The # is shown by the page, so a typed one is not part of the tag.
        .map((t) => normalizeLineText(t).replace(/^#+/, ""))
        .filter(Boolean),
    ),
  ];
  return unique.length > 0 ? unique : null;
}

export const tagsSchema = z
  .array(
    z
      .string()
      .min(LIMITS.tagMinLen)
      .max(LIMITS.tagMaxLen, `tagLong:${LIMITS.tagMaxLen}`),
  )
  .max(LIMITS.tagsMaxCount, `tagsMany:${LIMITS.tagsMaxCount}`)
  .nullable();

export const poemSubmissionSchema = z.object({
  title: z
    .string()
    .transform(normalizeLineText)
    .pipe(
      z
        .string()
        .min(LIMITS.titleMin, "titleRequired")
        .max(LIMITS.titleMax, `titleLong:${LIMITS.titleMax}`),
    ),
  body: z
    .string()
    .transform(normalizePoemBody)
    .pipe(
      z
        .string()
        .min(LIMITS.bodyMin, "bodyRequired")
        .max(LIMITS.bodyMax, `bodyLong:${LIMITS.bodyMax}`)
        .refine(
          (val) => val.split("\n").length <= LIMITS.bodyMaxLines,
          `bodyLines:${LIMITS.bodyMaxLines}`,
        ),
    ),
  source: z
    .string()
    .transform(normalizeLineText)
    .pipe(
      z
        .string()
        .min(LIMITS.sourceMin, "sourceRequired")
        .max(LIMITS.sourceMax, `sourceLong:${LIMITS.sourceMax}`),
    ),
  categoryId: z.string().uuid("categoryRequired"),
  tags: tagsSchema,
});

export const reportSchema = z.object({
  poemId: z.string().uuid("poemGone"),
  reason: z
    .string()
    .transform(normalizePoemBody)
    .pipe(
      z
        .string()
        .min(LIMITS.reportReasonMin, "reasonRequired")
        .max(
          LIMITS.reportReasonMax,
          `reasonLong:${LIMITS.reportReasonMax}`,
        ),
    ),
});

export const rejectionReasonSchema = z
  .string()
  .transform(normalizePoemBody)
  .pipe(
    z
      .string()
      .min(1, "reasonRequired")
      .max(
        LIMITS.rejectionReasonMax,
        `reasonLong:${LIMITS.rejectionReasonMax}`,
      ),
  );

export const poetProfileSchema = z.object({
  nameAm: z
    .string()
    .transform(normalizeLineText)
    .pipe(
      z
        .string()
        .min(LIMITS.poetNameMin, "poetNameRequired")
        .max(
          LIMITS.poetNameMax,
          `poetNameLong:${LIMITS.poetNameMax}`,
        ),
    ),
  nameEn: z
    .string()
    .transform(normalizeLineText)
    .pipe(
      z
        .string()
        .max(
          LIMITS.poetNameMax,
          `poetNameLong:${LIMITS.poetNameMax}`,
        ),
    ),
  bio: z
    .string()
    .transform(normalizePoemBody)
    .pipe(
      z
        .string()
        .max(LIMITS.bioMax, `bioLong:${LIMITS.bioMax}`),
    ),
});

export const categorySchema = z.object({
  nameAm: z
    .string()
    .transform(normalizeLineText)
    .pipe(
      z
        .string()
        .min(LIMITS.categoryNameMin, "categoryNames")
        .max(
          LIMITS.categoryNameMax,
          "checkInput",
        ),
    ),
  nameEn: z
    .string()
    .transform(normalizeLineText)
    .pipe(
      z
        .string()
        .min(LIMITS.categoryNameMin, "categoryNames")
        .max(
          LIMITS.categoryNameMax,
          "checkInput",
        ),
    ),
});

export const emailSchema = z
  .string()
  .transform(normalizeLineText)
  .pipe(z.string().email("emailInvalid").max(254));

export const searchQuerySchema = z
  .string()
  .transform(normalizeLineText)
  .pipe(z.string().max(LIMITS.searchQueryMax));

/**
 * Validates that a user-supplied URL is safe (http/https only) to prevent
 * javascript:/data:/vbscript: URI XSS.
 */
export function safeExternalUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}
