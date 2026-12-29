/**
 * Shared validation and abuse-prevention limits.
 * Keep in sync with CHECK constraints and trigger caps in
 * supabase/migrations/20261221010000_security_hardening.sql.
 */
export const LIMITS = {
  titleMin: 1,
  titleMax: 200,
  bodyMin: 1,
  bodyMax: 20_000,
  bodyMaxLines: 400,
  sourceMin: 1,
  sourceMax: 500,
  poetNameMin: 1,
  poetNameMax: 120,
  bioMax: 2_000,
  reportReasonMin: 1,
  reportReasonMax: 1_000,
  rejectionReasonMax: 1_000,
  /** Why a poem was removed or a member banned. */
  moderationReasonMax: 500,
  categoryNameMin: 1,
  categoryNameMax: 60,
  categoryDescriptionMax: 1_000,
  tagsMaxCount: 10,
  tagMinLen: 1,
  tagMaxLen: 40,
  birthYearMin: 1000,
  birthYearMax: 2200,
  searchQueryMin: 1,
  searchQueryMax: 120,
  /** Verse search takes whole pasted stanzas. */
  verseQueryMax: 1_000,
  pendingSubmissionsMax: 10,
  submissionsPer24hMax: 20,
  reportsPer24hMax: 10,
} as const;
