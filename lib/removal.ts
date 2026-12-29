/** What the moderation actions on removed poems and banned members can answer. */
export type RemovalError = "invalid" | "rateLimited" | "notFound" | "expired" | "staff" | "bothMembers" | "notJoinable" | "changed" | "disputed" | "failed";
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

/** Stored as the reason when a ban rejects waiting poems; the page translates it. */
export const BANNED_REASON = "account-banned";

export type StaffPoet = {
  id: string;
  slug: string;
  name_am: string;
  name_en: string | null;
  bio: string | null;
  birth_year: number | null;
  verified: boolean;
  /** Set while the star waits because the poet changed their name. */
  reverify_since: string | null;
  is_member: boolean;
  is_folk: boolean;
  poem_count: number;
  total_count: number;
};

/** A published poem as stored, for the moderators' form. */
export type EditablePoem = {
  id: string;
  title: string;
  body: string;
  categoryId: string;
  tags: string[];
  source: string;
  attribution: string;
  poet: { id: string; name_am: string; name_en: string | null } | null;
};

/** Who sent a poem in, as far as a moderator needs to know to ban them. */
export type Submitter = { id: string; banned: boolean; poems: number };
