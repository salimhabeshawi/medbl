import type { UserRole } from "@/lib/moderation";

/** A row from search_users_for_admin() / recent_users_for_admin(). */
export type AdminUser = {
  id: string;
  email: string;
  role: UserRole;
  created_at: string;
  last_sign_in_at: string | null;
  providers: string[];
  poet_name_am: string | null;
  poet_name_en: string | null;
  poems_count: number;
  is_banned: boolean;
};

/** A row from list_moderators(). */
export type ModeratorRow = {
  id: string;
  email: string;
  role: UserRole;
  last_sign_in_at: string | null;
  poet_name_am: string | null;
  poet_name_en: string | null;
  reviews_done: number;
  moderator_since: string | null;
};

export type AdminError = "invalid" | "rateLimited" | "banned" | "userNotFound" | "failed";
