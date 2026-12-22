import { z } from "zod";
import { LIMITS } from "@/lib/limits";

// Zero-width characters and ASCII control chars (excluding \n, \r, \t for bodies).
const ZERO_WIDTH_RE = /[\u200B-\u200D\uFEFF]/g;
const CTRL_SINGLE_LINE_RE = /[\x00-\x1F\x7F]/g;
const CTRL_MULTI_LINE_RE = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g;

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
        .map((t) => normalizeLineText(t))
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
      .max(LIMITS.tagMaxLen, `Each tag must be at most ${LIMITS.tagMaxLen} characters.`),
  )
  .max(LIMITS.tagsMaxCount, `You can add at most ${LIMITS.tagsMaxCount} tags.`)
  .nullable();

export const poemSubmissionSchema = z.object({
  title: z
    .string()
    .transform(normalizeLineText)
    .pipe(
      z
        .string()
        .min(LIMITS.titleMin, "Poem title is required.")
        .max(LIMITS.titleMax, `Poem title must be at most ${LIMITS.titleMax} characters.`),
    ),
  body: z
    .string()
    .transform(normalizePoemBody)
    .pipe(
      z
        .string()
        .min(LIMITS.bodyMin, "Poem body is required.")
        .max(LIMITS.bodyMax, `Poem body must be at most ${LIMITS.bodyMax} characters.`)
        .refine(
          (val) => val.split("\n").length <= LIMITS.bodyMaxLines,
          `Poem body must be at most ${LIMITS.bodyMaxLines} lines.`,
        ),
    ),
  source: z
    .string()
    .transform(normalizeLineText)
    .pipe(
      z
        .string()
        .min(LIMITS.sourceMin, "Source is required.")
        .max(LIMITS.sourceMax, `Source must be at most ${LIMITS.sourceMax} characters.`),
    ),
  categoryId: z.string().uuid("Please choose a valid category."),
  tags: tagsSchema,
});

export const reportSchema = z.object({
  poemId: z.string().uuid("Invalid poem."),
  reason: z
    .string()
    .transform(normalizePoemBody)
    .pipe(
      z
        .string()
        .min(LIMITS.reportReasonMin, "Please describe the problem with this poem.")
        .max(
          LIMITS.reportReasonMax,
          `Please keep the reason under ${LIMITS.reportReasonMax} characters.`,
        ),
    ),
});

export const rejectionReasonSchema = z
  .string()
  .transform(normalizePoemBody)
  .pipe(
    z
      .string()
      .min(1, "A rejection reason is required.")
      .max(
        LIMITS.rejectionReasonMax,
        `Rejection reason must be at most ${LIMITS.rejectionReasonMax} characters.`,
      ),
  );

export const poetProfileSchema = z.object({
  nameAm: z
    .string()
    .transform(normalizeLineText)
    .pipe(
      z
        .string()
        .min(LIMITS.poetNameMin, "The poet's Amharic name is required.")
        .max(
          LIMITS.poetNameMax,
          `Poet name must be at most ${LIMITS.poetNameMax} characters.`,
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
          `Poet name must be at most ${LIMITS.poetNameMax} characters.`,
        ),
    ),
  bio: z
    .string()
    .transform(normalizePoemBody)
    .pipe(
      z
        .string()
        .max(LIMITS.bioMax, `Biography must be at most ${LIMITS.bioMax} characters.`),
    ),
});

export const categorySchema = z.object({
  nameAm: z
    .string()
    .transform(normalizeLineText)
    .pipe(
      z
        .string()
        .min(LIMITS.categoryNameMin, "Amharic category name is required.")
        .max(
          LIMITS.categoryNameMax,
          `Category name must be at most ${LIMITS.categoryNameMax} characters.`,
        ),
    ),
  nameEn: z
    .string()
    .transform(normalizeLineText)
    .pipe(
      z
        .string()
        .min(LIMITS.categoryNameMin, "English category name is required.")
        .max(
          LIMITS.categoryNameMax,
          `Category name must be at most ${LIMITS.categoryNameMax} characters.`,
        ),
    ),
});

export const emailSchema = z
  .string()
  .transform(normalizeLineText)
  .pipe(z.string().email("Please enter a valid email address.").max(254));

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
