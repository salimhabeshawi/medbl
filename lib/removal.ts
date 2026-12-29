/** What the moderation actions on removed poems and banned members can answer. */
export type RemovalError = "invalid" | "rateLimited" | "notFound" | "expired" | "staff" | "failed";
export type RemovalResult = { ok: true; count: number } | { ok: false; error: RemovalError };

export type RemovedPoem = {
  id: string;
  poem_number: number;
  title: string | null;
  title_hidden: boolean;
  poet_name_am: string | null;
  poet_name_en: string | null;
  reason: string;
  removed_at: string;
  /** Null once the text has been erased. */
  restorable_until: string | null;
  removed_with_ban: boolean;
  favorites_count: number;
  total_count: number;
};

export type BannedMember = {
  id: string;
  poet_name_am: string | null;
  poet_name_en: string | null;
  banned_at: string;
  reason: string | null;
  poems_count: number;
  restorable_count: number;
};

/** Who sent a poem in, as far as a moderator needs to know to ban them. */
export type Submitter = { id: string; banned: boolean; poems: number };
