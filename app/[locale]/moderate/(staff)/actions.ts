"use server";

import { z } from "zod";
import { getCurrentUserWithRole, isModerator } from "@/lib/moderation";
import type { FormState } from "@/app/actions";
import type { CategorySelectRecord } from "@/components/category-select";
import { firstIssue, rateLimitError, type ActionError } from "@/lib/action-errors";
import { currentEcYear, ecToGc } from "@/lib/calendar";
import { mapDbError } from "@/lib/errors";
import { LIMITS } from "@/lib/limits";
import { publicPathsOfPoems } from "@/lib/public/paths";
import { ownDataChanged, publicContentChanged } from "@/lib/public/revalidate";
import { checkRateLimit } from "@/lib/rate-limit";
import { firstRelation } from "@/lib/relations";
import type { EditablePoem, RemovalError, RemovalResult } from "@/lib/removal";
import type { ComparedLine } from "@/lib/repeats";
import { submissionState } from "@/lib/submission-guard";
import { pingIndexNow } from "@/lib/seo/indexnow";
import { isUuid, poetPath } from "@/lib/seo/urls";
import { createClient } from "@/lib/supabase/server";
import {
  normalizeText,
  parseAndNormalizeTags,
  poemSubmissionSchema,
  poetProfileSchema,
} from "@/lib/validation";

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

const removal = z.object({ poemId: id, reason, hideTitle: z.boolean() });

/** Takes a poem down. It can be restored for 30 days. */
export async function removePoem(input: z.input<typeof removal>): Promise<RemovalResult> {
  const parsed = removal.safeParse(input);
  if (!parsed.success) return refuse("invalid");
  const { poemId, hideTitle } = parsed.data;
  return asStaff(async (supabase) => {
    const paths = await publicPathsOfPoems(supabase, { id: poemId });
    const { error } = await supabase.rpc("remove_poem", {
      p_poem_id: poemId,
      p_reason: parsed.data.reason,
      p_hide_title: hideTitle,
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

const memberPoems = z.object({ userId: id, reason });

/** Removes the poems of someone who is already banned. */
export async function removeMemberPoems(input: z.input<typeof memberPoems>): Promise<RemovalResult> {
  const parsed = memberPoems.safeParse(input);
  if (!parsed.success) return refuse("invalid");
  return asStaff(async (supabase) => {
    const paths = await publicPathsOfPoems(supabase, { submittedBy: parsed.data.userId });
    const { data, error } = await supabase.rpc("remove_member_poems", {
      p_user_id: parsed.data.userId,
      p_reason: parsed.data.reason,
    });
    if (error) return refuse(errorOf(error));
    if (paths.length > 0) pingIndexNow(paths);
    publicContentChanged();
    return { ok: true, count: Number(data ?? 0) };
  });
}

// ---- Published poems

/** The poem as stored. The public page shows a poem without a title differently. */
export async function loadPoemForEdit(
  poemId: string,
): Promise<{ poem: EditablePoem; categories: CategorySelectRecord[] } | null> {
  if (!id.safeParse(poemId).success) return null;
  const user = await getCurrentUserWithRole();
  if (!user || !isModerator(user.role)) return null;
  const supabase = await createClient();
  const [{ data: poem }, { data: categories }] = await Promise.all([
    supabase
      .from("poems")
      .select("id, title, body, category_id, tags, source, attribution_status, poets(id, name_am, name_en)")
      .eq("id", poemId)
      .maybeSingle(),
    supabase.from("categories").select("id, name_am, name_en").order("name_en"),
  ]);
  if (!poem) return null;
  return {
    poem: {
      id: poem.id,
      title: poem.title,
      body: poem.body,
      categoryId: poem.category_id ?? "",
      tags: poem.tags ?? [],
      source: poem.source ?? "",
      attribution: poem.attribution_status,
      poet: firstRelation<NonNullable<EditablePoem["poet"]>>(poem.poets) ?? null,
    },
    categories: categories ?? [],
  };
}

async function staffClient(): Promise<{ supabase: Client } | { error: ActionError }> {
  const user = await getCurrentUserWithRole();
  if (!user) return { error: "signInFirst" };
  if (!isModerator(user.role)) return { error: "notAllowed" };
  const supabase = await createClient();
  const limit = await checkRateLimit(supabase, "moderationAction", user.id);
  return limit.allowed ? { supabase } : { error: rateLimitError(limit.retryAfterSeconds) };
}

const attribution = z.enum(["community", "verified", "disputed"]);

/** Corrects a published poem. Its number and address stay. */
export async function updatePoem(_prev: FormState, formData: FormData): Promise<FormState> {
  const access = await staffClient();
  if ("error" in access) return access;
  const { supabase } = access;
  const text = (name: string) => String(formData.get(name) ?? "");

  const poemId = text("poem_id");
  const poetId = text("poet_id");
  if (!id.safeParse(poemId).success) return { error: "poemGone" };
  if (!id.safeParse(poetId).success) return { error: "poetMissing" };
  const parsed = poemSubmissionSchema.safeParse({
    title: text("title"),
    body: text("body"),
    source: text("source"),
    categoryId: text("category_id"),
    tags: parseAndNormalizeTags(text("tags")),
  });
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const status = attribution.safeParse(text("attribution_status"));

  const before = await publicPathsOfPoems(supabase, { id: poemId });
  const { error } = await supabase.rpc("update_published_poem", {
    p_poem_id: poemId,
    p_title: parsed.data.title,
    p_body: parsed.data.body,
    p_category_id: parsed.data.categoryId,
    p_tags: parsed.data.tags,
    p_source: parsed.data.source,
    p_poet_id: poetId,
    p_attribution_status: status.success ? status.data : "disputed",
  });
  if (error?.code === "P0002") return { error: "poemGone" };
  if (error?.code === "23503") return { error: "poetGone" };
  if (error) return { error: mapDbError(error) };
  const after = await publicPathsOfPoems(supabase, { id: poemId });
  pingIndexNow([...new Set([...before, ...after])]);
  publicContentChanged();
  return { success: true };
}

// ---- Poets

async function pathOfPoet(supabase: Client, poetId: string): Promise<string[]> {
  const { data } = await supabase.from("poets").select("slug").eq("id", poetId).maybeSingle();
  return data ? [poetPath(data.slug)] : [];
}

export async function updatePoet(_prev: FormState, formData: FormData): Promise<FormState> {
  const access = await staffClient();
  if ("error" in access) return access;
  const { supabase } = access;
  const text = (name: string) => String(formData.get(name) ?? "");
  const poetId = text("poet_id");
  if (!id.safeParse(poetId).success) return { error: "poetGone" };
  const parsed = poetProfileSchema.safeParse({
    nameAm: text("name_am"),
    nameEn: text("name_en"),
    bio: text("bio"),
  });
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  // Typed as an Ethiopian year, stored as a Gregorian one, as on /profile.
  const year = text("birth_year").trim();
  if (year && (!/^\d{4}$/.test(year) || Number(year) < 1000 || Number(year) > currentEcYear())) {
    return { error: "birthYear" };
  }
  const { error } = await supabase.rpc("update_poet", {
    p_poet_id: poetId,
    p_name_am: parsed.data.nameAm,
    p_name_en: parsed.data.nameEn,
    p_birth_year: year ? ecToGc(Number(year)) : null,
    p_bio: parsed.data.bio,
  });
  if (error?.code === "P0002") return { error: "poetGone" };
  if (error) return { error: mapDbError(error) };
  pingIndexNow(await pathOfPoet(supabase, poetId));
  publicContentChanged();
  return { success: true };
}

export async function setPoetVerified(poetId: string, verified: boolean): Promise<RemovalResult> {
  if (!id.safeParse(poetId).success) return refuse("invalid");
  return asStaff(async (supabase) => {
    const { error } = await supabase.rpc("set_poet_verified", {
      p_poet_id: poetId,
      p_verified: verified,
    });
    if (error) return refuse(errorOf(error));
    publicContentChanged();
    return { ok: true, count: 1 };
  });
}

/** How many poems a poet has, for the choice of which record to keep. */
export async function countPoemsOfPoet(poetId: string): Promise<number | null> {
  if (!id.safeParse(poetId).success) return null;
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("poems")
    .select("id", { count: "exact", head: true })
    .eq("poet_id", poetId);
  return error ? null : (count ?? 0);
}

/** Makes one poet of two records. The old address leads to the kept one. */
export async function mergePoets(keepId: string, duplicateId: string): Promise<RemovalResult> {
  if (!id.safeParse(keepId).success || !id.safeParse(duplicateId).success) return refuse("invalid");
  return asStaff(async (supabase) => {
    const paths = [
      ...(await pathOfPoet(supabase, keepId)),
      ...(await pathOfPoet(supabase, duplicateId)),
    ];
    const { error } = await supabase.rpc("merge_poets", {
      p_keep_id: keepId,
      p_duplicate_id: duplicateId,
    });
    if (error?.code === "23505") return refuse("bothMembers");
    if (error?.code === "22023") return refuse("notJoinable");
    if (error) return refuse(errorOf(error));
    pingIndexNow(paths);
    publicContentChanged();
    return { ok: true, count: 1 };
  });
}

// ---- Repeated poems

const decision = z.object({
  submissionId: id,
  poemId: id,
  seenTitle: z.string().max(LIMITS.titleMax * 2),
  seenBody: z.string().max(LIMITS.bodyMax * 2),
});

function repeatError(error: DbError): RemovalError {
  if (error?.code === "P0002" || error?.code === "23503") return "notFound";
  if (error?.code === "22023") return "disputed";
  return "failed";
}

/** Rejects a waiting poem that is already published. The submitter gets a link to it. */
export async function rejectAsRepeat(input: z.input<typeof decision>): Promise<RemovalResult> {
  const parsed = decision.safeParse(input);
  if (!parsed.success) return refuse("invalid");
  const { submissionId, poemId, seenTitle, seenBody } = parsed.data;
  return asStaff(async (supabase) => {
    const state = await submissionState(supabase, submissionId, { title: seenTitle, body: seenBody });
    if (state !== "unchanged") return refuse(state === "changed" ? "changed" : "notFound");
    const { error } = await supabase.rpc("reject_as_repeat", {
      p_submission_id: submissionId,
      p_poem_id: poemId,
    });
    if (error) return refuse(repeatError(error));
    ownDataChanged();
    return { ok: true, count: 1 };
  });
}

const completion = decision.extend({ body: poemSubmissionSchema.shape.body });

/** Gives a published poem the longer text of a submission. */
export async function completePoem(input: z.input<typeof completion>): Promise<RemovalResult> {
  const parsed = completion.safeParse(input);
  if (!parsed.success) return refuse("invalid");
  const { submissionId, poemId, seenTitle, seenBody, body } = parsed.data;
  return asStaff(async (supabase) => {
    const state = await submissionState(supabase, submissionId, { title: seenTitle, body: seenBody });
    if (state !== "unchanged") return refuse(state === "changed" ? "changed" : "notFound");
    const { error } = await supabase.rpc("complete_poem", {
      p_submission_id: submissionId,
      p_poem_id: poemId,
      p_body: body,
    });
    if (error) return refuse(repeatError(error));
    pingIndexNow(await publicPathsOfPoems(supabase, { id: poemId }));
    publicContentChanged();
    return { ok: true, count: 1 };
  });
}

const comparison = z.object({
  /** The new text, or the published poem that has it. */
  text: z.union([z.object({ body: z.string().max(LIMITS.bodyMax * 2) }), z.object({ poemId: id })]),
  source: z.enum(["poem", "submission", "removed"]),
  id,
});

/** Both texts line by line. Null when the other text was erased. */
export async function compareTexts(
  input: z.input<typeof comparison>,
): Promise<{ lines: ComparedLine[] } | { error: ActionError }> {
  const parsed = comparison.safeParse(input);
  if (!parsed.success) return { error: "failed" };
  const access = await staffClient();
  if ("error" in access) return access;
  const { supabase } = access;
  const { text, source } = parsed.data;
  let body = "body" in text ? text.body : null;
  if ("poemId" in text) {
    const { data } = await supabase.from("poems").select("body").eq("id", text.poemId).maybeSingle();
    body = data?.body ?? null;
  }
  if (body === null) return { error: "poemGone" };
  const { data, error } = await supabase.rpc("compare_with", {
    p_body: body,
    p_source: source,
    p_id: parsed.data.id,
  });
  if (error) return { error: error.code === "P0002" ? "textErased" : "failed" };
  return { lines: data as ComparedLine[] };
}

/** "These are different poems." The pair is not shown again. */
export async function dismissRepeat(poemId: string, otherId: string): Promise<RemovalResult> {
  if (!id.safeParse(poemId).success || !id.safeParse(otherId).success) return refuse("invalid");
  return asStaff(async (supabase) => {
    const { error } = await supabase.rpc("dismiss_repeats", {
      p_poem_id: poemId,
      p_other_ids: [otherId],
    });
    if (error) return refuse("failed");
    ownDataChanged();
    return { ok: true, count: 1 };
  });
}

/** Both stay readable, but search engines are pointed to the original. */
export async function markAsCopy(copyId: string, originalId: string): Promise<RemovalResult> {
  if (!id.safeParse(copyId).success || !id.safeParse(originalId).success) return refuse("invalid");
  return asStaff(async (supabase) => {
    const { error } = await supabase.rpc("mark_poem_duplicate", {
      p_poem_id: copyId,
      p_canonical_poem_id: originalId,
    });
    if (error) return refuse("failed");
    pingIndexNow(await publicPathsOfPoems(supabase, { id: copyId }));
    publicContentChanged();
    return { ok: true, count: 1 };
  });
}
