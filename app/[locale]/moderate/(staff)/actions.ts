"use server";

import { z } from "zod";
import { getCurrentUserWithRole, isModerator } from "@/lib/moderation";
import { LIMITS } from "@/lib/limits";
import { publicPathsOfPoems } from "@/lib/public/paths";
import { publicContentChanged } from "@/lib/public/revalidate";
import { checkRateLimit } from "@/lib/rate-limit";
import type { RemovalError, RemovalResult } from "@/lib/removal";
import { pingIndexNow } from "@/lib/seo/indexnow";
import { isUuid } from "@/lib/seo/urls";
import { createClient } from "@/lib/supabase/server";
import { normalizeText } from "@/lib/validation";

const id = z.string().refine(isUuid);
const reason = z
  .string()
  .transform((raw) => normalizeText(raw, true).trim())
  .pipe(z.string().min(1).max(LIMITS.moderationReasonMax));

type Client = Awaited<ReturnType<typeof createClient>>;
type DbError = { code?: string } | null;

const refuse = (error: RemovalError): RemovalResult => ({ ok: false, error });

function errorOf(error: DbError, forbidden: RemovalError = "failed"): RemovalError {
  if (error?.code === "P0002") return "notFound";
  if (error?.code === "42501") return forbidden;
  if (error?.code === "22023") return "expired";
  return "failed";
}

/** Signed in, a moderator, and not too fast. The database checks the role again. */
async function asStaff(run: (supabase: Client) => Promise<RemovalResult>): Promise<RemovalResult> {
  const user = await getCurrentUserWithRole();
  if (!user || !isModerator(user.role)) return refuse("failed");
  const supabase = await createClient();
  if (!(await checkRateLimit(supabase, "moderationAction", user.id)).allowed) {
    return refuse("rateLimited");
  }
  return run(supabase);
}

const removal = z.object({ reportId: id, reason, hideTitle: z.boolean() });

/** Takes a reported, disputed poem down. It can be restored for 30 days. */
export async function removeReportedPoem(input: z.input<typeof removal>): Promise<RemovalResult> {
  const parsed = removal.safeParse(input);
  if (!parsed.success) return refuse("invalid");
  return asStaff(async (supabase) => {
    const { data: report } = await supabase
      .from("reports")
      .select("poem_id, status, poems(attribution_status)")
      .eq("id", parsed.data.reportId)
      .maybeSingle();
    const poem = Array.isArray(report?.poems) ? report.poems[0] : report?.poems;
    if (!report || !poem) return refuse("notFound");
    // Only an open report on a poem already marked disputed leads here.
    if (report.status !== "open" || poem.attribution_status !== "disputed") return refuse("invalid");
    const paths = await publicPathsOfPoems(supabase, { id: report.poem_id });
    const { error } = await supabase.rpc("remove_poem", {
      p_poem_id: report.poem_id,
      p_reason: parsed.data.reason,
      p_hide_title: parsed.data.hideTitle,
    });
    if (error) return refuse(errorOf(error));
    pingIndexNow(paths);
    publicContentChanged();
    return { ok: true, count: 1 };
  });
}

export async function restorePoem(poemId: string): Promise<RemovalResult> {
  if (!id.safeParse(poemId).success) return refuse("invalid");
  return asStaff(async (supabase) => {
    const { error } = await supabase.rpc("restore_poem", { p_poem_id: poemId });
    if (error) return refuse(errorOf(error));
    pingIndexNow(await publicPathsOfPoems(supabase, { id: poemId }));
    publicContentChanged();
    return { ok: true, count: 1 };
  });
}

/** Erases the text of a removed poem before its 30 days are over. */
export async function eraseRemovedPoem(poemId: string): Promise<RemovalResult> {
  if (!id.safeParse(poemId).success) return refuse("invalid");
  return asStaff(async (supabase) => {
    const { error } = await supabase.rpc("erase_removed_poem", { p_poem_id: poemId });
    if (error) return refuse(errorOf(error));
    publicContentChanged();
    return { ok: true, count: 1 };
  });
}

const ban = z.object({ userId: id, reason, removePoems: z.boolean() });

export async function banMember(input: z.input<typeof ban>): Promise<RemovalResult> {
  const parsed = ban.safeParse(input);
  if (!parsed.success) return refuse("invalid");
  const { userId, removePoems } = parsed.data;
  return asStaff(async (supabase) => {
    const paths = removePoems ? await publicPathsOfPoems(supabase, { submittedBy: userId }) : [];
    const { data, error } = await supabase.rpc("ban_member", {
      p_user_id: userId,
      p_reason: parsed.data.reason,
      p_remove_poems: removePoems,
    });
    if (error) return refuse(errorOf(error, "staff"));
    if (paths.length > 0) pingIndexNow(paths);
    publicContentChanged();
    return { ok: true, count: Number(data ?? 0) };
  });
}

const unban = z.object({ userId: id, restorePoems: z.boolean() });

export async function unbanMember(input: z.input<typeof unban>): Promise<RemovalResult> {
  const parsed = unban.safeParse(input);
  if (!parsed.success) return refuse("invalid");
  const { userId, restorePoems } = parsed.data;
  return asStaff(async (supabase) => {
    const { data, error } = await supabase.rpc("unban_member", {
      p_user_id: userId,
      p_restore_poems: restorePoems,
    });
    if (error) return refuse(errorOf(error));
    if (restorePoems) pingIndexNow(await publicPathsOfPoems(supabase, { submittedBy: userId }));
    publicContentChanged();
    return { ok: true, count: Number(data ?? 0) };
  });
}
