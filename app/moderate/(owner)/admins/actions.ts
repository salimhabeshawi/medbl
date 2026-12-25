"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireSuperAdmin } from "@/lib/auth/roles";
import type { AdminError, AdminUser } from "@/lib/admin-users";
import { logSecurityEvent } from "@/lib/logger";
import { checkRateLimit } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { searchQuerySchema } from "@/lib/validation";

type Failure = { ok: false; error: AdminError };

/** Users matching an email or poet name; the newest accounts when empty. */
export async function searchUsers(
  query: string,
): Promise<{ ok: true; users: AdminUser[] } | Failure> {
  const user = await requireSuperAdmin();
  const parsed = searchQuerySchema.safeParse(query);
  if (!parsed.success) return { ok: false, error: "invalid" };

  const supabase = await createClient();
  const limit = await checkRateLimit(supabase, "adminSearch", user.id);
  if (!limit.allowed) return { ok: false, error: "rateLimited" };

  const { data, error } =
    parsed.data === ""
      ? await supabase.rpc("recent_users_for_admin", { p_limit: 10 })
      : await supabase.rpc("search_users_for_admin", { p_query: parsed.data, p_limit: 20 });
  if (error) return { ok: false, error: "failed" };
  return { ok: true, users: (data ?? []) as AdminUser[] };
}

async function setModerator(
  userId: string,
  makeModerator: boolean,
): Promise<{ ok: true } | Failure> {
  const user = await requireSuperAdmin();
  const parsed = z.string().uuid().safeParse(userId);
  if (!parsed.success) return { ok: false, error: "invalid" };

  const supabase = await createClient();
  const limit = await checkRateLimit(supabase, "moderationAction", user.id);
  if (!limit.allowed) return { ok: false, error: "rateLimited" };

  const { error } = await supabase.rpc("set_moderator", {
    p_user_id: parsed.data,
    p_make_moderator: makeModerator,
  });
  if (error) {
    if (error.code === "P0001") return { ok: false, error: "banned" };
    if (error.code === "P0002") return { ok: false, error: "userNotFound" };
    return { ok: false, error: "failed" };
  }

  logSecurityEvent("role_changed", {
    actorId: user.id,
    targetId: parsed.data,
    reason: makeModerator ? "promoted" : "demoted",
  });
  revalidatePath("/moderate", "layout");
  return { ok: true };
}

export async function addModerator(userId: string) {
  return setModerator(userId, true);
}

export async function removeModerator(userId: string) {
  return setModerator(userId, false);
}
