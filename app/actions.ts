"use server";

import { ownDataChanged, publicContentChanged } from "@/lib/public/revalidate";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { RECOVERY_COOKIE } from "@/lib/recovery";
import { createClient } from "@/lib/supabase/server";
import { currentEcYear, ecToGc } from "@/lib/calendar";
import { getSiteUrl } from "@/lib/env";
import { safeRedirectPath } from "@/lib/safe-redirect";
import { mapAuthError, mapDbError } from "@/lib/errors";
import { firstIssue, rateLimitError, type ActionError } from "@/lib/action-errors";
import { logSecurityEvent } from "@/lib/logger";
import { sendPasswordChangedEmail, sendSignInEmail } from "@/lib/account-emails";
import { pingIndexNow } from "@/lib/seo/indexnow";
import { categoryPath, isUuid, poetPath } from "@/lib/seo/urls";
import type { PublishedRepeat } from "@/lib/repeats";
import { submissionState } from "@/lib/submission-guard";
import { publicPathsOfPoems } from "@/lib/public/paths";
import {
  emailSchema,
  normalizePoemBody,
  poemSubmissionSchema,
  poetProfileSchema,
  parseAndNormalizeTags,
  rejectionReasonSchema,
  reportSchema,
} from "@/lib/validation";
import {
  checkRateLimit,
  getClientIp,
  type RateLimitName,
} from "@/lib/rate-limit";

async function enforceRateLimit(
  supabase: Awaited<ReturnType<typeof createClient>>,
  name: RateLimitName,
  identifier: string,
): Promise<ActionError | null> {
  const result = await checkRateLimit(supabase, name, identifier);
  if (!result.allowed) {
    logSecurityEvent("rate_limit_hit", { actorId: identifier, reason: name });
    return rateLimitError(result.retryAfterSeconds);
  }
  return null;
}

/** The database refuses a banned member like any other forbidden write. Say why. */
async function writeError(
  supabase: Awaited<ReturnType<typeof createClient>>,
  error: { code?: string; message?: string },
  fallback: ActionError,
): Promise<ActionError> {
  if (error.code === "42501") {
    const { data: banned } = await supabase.rpc("is_banned");
    if (banned === true) return "suspended";
  }
  return mapDbError(error, fallback);
}

function humanAuthError(
  error: { code?: string; message?: string } | null | undefined,
): ActionError {
  return mapAuthError(error);
}

function authInternalPath(value: string | null): string | null {
  if (!value) return null;
  const safe = safeRedirectPath(value, "");
  return safe || null;
}

// Back to an auth page with a message, without losing where the reader was
// headed: one mistyped password used to drop the return path.
function authUrl(
  path: "/login" | "/signup",
  params: { error?: ActionError; message?: ActionError; next: string | null },
): string {
  const search = new URLSearchParams();
  if (params.error) search.set("error", params.error);
  if (params.message) search.set("message", params.message);
  if (params.next) search.set("next", params.next);
  return `${path}?${search.toString()}`;
}

export async function login(formData: FormData) {
  const supabase = await createClient();

  const data = {
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  };
  const next = authInternalPath(String(formData.get("next") ?? ""));

  const ip = await getClientIp();
  const [ipLimit, emailLimit] = await Promise.all([
    checkRateLimit(supabase, "loginIp", ip),
    data.email.trim()
      ? checkRateLimit(supabase, "loginEmail", data.email)
      : Promise.resolve({ allowed: true, remaining: 1, retryAfterSeconds: 0 }),
  ]);
  if (!ipLimit.allowed || !emailLimit.allowed) {
    const retryAfter = Math.max(
      ipLimit.allowed ? 0 : ipLimit.retryAfterSeconds,
      emailLimit.allowed ? 0 : emailLimit.retryAfterSeconds,
    );
    redirect(authUrl("/login", { error: rateLimitError(retryAfter), next }));
  }

  const captchaToken = String(formData.get("captcha_token") ?? "").trim();

  const { data: signInData, error } = await supabase.auth.signInWithPassword({
    ...data,
    ...(captchaToken ? { options: { captchaToken } } : {}),
  });

  if (error) {
    const code = (error as { code?: string }).code;
    logSecurityEvent(
      code === "captcha_failed" ? "auth_captcha_failed" : "auth_login_failed",
      {
        route: "login",
        code,
      },
    );
    redirect(authUrl("/login", { error: humanAuthError(error), next }));
  }

  sendSignInEmail(supabase, signInData.user);

  ownDataChanged();
  redirect(next ?? "/home");
}

export async function signup(formData: FormData) {
  const supabase = await createClient();

  const data = {
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  };
  const next = authInternalPath(String(formData.get("next") ?? ""));

  const ip = await getClientIp();
  const rateLimitErr = await enforceRateLimit(supabase, "signupIp", ip);
  if (rateLimitErr) {
    redirect(authUrl("/signup", { error: rateLimitErr, next }));
  }

  const captchaToken = String(formData.get("captcha_token") ?? "").trim();

  const { data: signUpData, error } = await supabase.auth.signUp({
    ...data,
    ...(captchaToken ? { options: { captchaToken } } : {}),
  });

  if (error) {
    const code = (error as { code?: string }).code;
    if (code === "captcha_failed") {
      logSecurityEvent("auth_captcha_failed", { route: "signup", code });
    }
    redirect(authUrl("/signup", { error: humanAuthError(error), next }));
  }

  ownDataChanged();

  if (signUpData.user?.identities?.length === 0) {
    // GoTrue returns success (no error) for an existing email and signals it
    // with an empty identities array, to avoid leaking account existence.
    redirect(authUrl("/signup", { error: "accountExists", next }));
  }

  if (signUpData.session === null) {
    // Email confirmation is enabled: the profile row is created by the
    // on_auth_user_created trigger when the user confirms, so just tell
    // them to check their inbox.
    redirect(
      authUrl("/login", {
        message:
          "checkInbox",
        next,
      }),
    );
  }

  redirect(next ?? "/home");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  ownDataChanged();
  redirect("/");
}

export async function toggleFavorite(
  poemId: string,
): Promise<{ favorited: boolean; favoriteCount?: number; error?: ActionError }> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { favorited: false, error: "signInFirst" };
  }

  const rateLimitErr = await enforceRateLimit(
    supabase,
    "toggleFavorite",
    user.id,
  );
  if (rateLimitErr) {
    return { favorited: false, error: rateLimitErr };
  }

  const { data: existing } = await supabase
    .from("favorites")
    .select("id")
    .eq("user_id", user.id)
    .eq("poem_id", poemId)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from("favorites")
      .delete()
      .eq("id", existing.id);
    if (error) {
      return {
        favorited: true,
        error: "failed",
      };
    }
    const { data: counts } = await supabase.rpc("get_poem_favorite_counts", {
      p_poem_ids: [poemId],
    });
    return {
      favorited: false,
      favoriteCount: Number(counts?.[0]?.favorite_count ?? 0),
    };
  }

  const { error } = await supabase
    .from("favorites")
    .insert({ user_id: user.id, poem_id: poemId });
  if (error) {
    if (error.code === "23505") {
      // Duplicate key — already favorited (fast double-click race). Treat as success.
      return { favorited: true };
    }
    // Removed while the reader had it open.
    if (error.code === "23503") return { favorited: false, error: "poemGone" };
    return {
      favorited: false,
      error: await writeError(supabase, error, "failed"),
    };
  }
  const { data: counts } = await supabase.rpc("get_poem_favorite_counts", {
    p_poem_ids: [poemId],
  });
  return {
    favorited: true,
    favoriteCount: Number(counts?.[0]?.favorite_count ?? 0),
  };
}

/** Takes the notice of a removed poem off the reader's favorites. */
export async function clearRemovedFavorite(poemId: string): Promise<{ ok: boolean }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || !isUuid(poemId)) return { ok: false };
  if (await enforceRateLimit(supabase, "toggleFavorite", user.id)) return { ok: false };
  const { error } = await supabase.rpc("clear_removed_favorite", { p_poem_id: poemId });
  if (error) return { ok: false };
  ownDataChanged();
  return { ok: true };
}

export type FormState = {
  error?: ActionError;
  success?: boolean;
  /** Nothing was sent yet: these published poems look like the one in the form. */
  repeats?: PublishedRepeat[];
};

export type CategoryFormState = { error?: ActionError; success?: boolean };

export async function createCategory(
  _prevState: CategoryFormState,
  formData: FormData,
): Promise<CategoryFormState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "signInFirst" };

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  if (!requireModeratorRole(profile?.role)) {
    return { error: "notAllowed" };
  }

  const rateLimitErr = await enforceRateLimit(
    supabase,
    "moderationAction",
    user.id,
  );
  if (rateLimitErr) return { error: rateLimitErr };

  const nameAm = String(formData.get("name_am") ?? "").trim();
  const nameEn = String(formData.get("name_en") ?? "").trim();
  if (!nameAm || !nameEn) return { error: "categoryNames" };

  const { error } = await supabase.from("categories").insert({
    name_am: nameAm,
    name_en: nameEn,
    created_by: user.id,
  });
  if (error?.code === "23505") {
    return { error: "categoryTaken" };
  }
  if (error) return { error: "failed" };
  publicContentChanged();
  return { success: true };
}

export async function updateCategory(
  _prevState: CategoryFormState,
  formData: FormData,
): Promise<CategoryFormState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "signInFirst" };

  const { data: profile } = await supabase.from("profiles").select("role").eq(
    "id",
    user.id,
  ).maybeSingle();
  if (!requireModeratorRole(profile?.role)) {
    return { error: "notAllowed" };
  }

  const rateLimitErr = await enforceRateLimit(
    supabase,
    "moderationAction",
    user.id,
  );
  if (rateLimitErr) return { error: rateLimitErr };

  const categoryId = String(formData.get("category_id") ?? "").trim();
  const nameAm = String(formData.get("name_am") ?? "").trim();
  const nameEn = String(formData.get("name_en") ?? "").trim();
  if (!categoryId || !nameAm || !nameEn) {
    return { error: "categoryNames" };
  }

  const { error } = await supabase.rpc("update_category", {
    p_category_id: categoryId,
    p_name_am: nameAm,
    p_name_en: nameEn,
  });
  if (error?.code === "23505") {
    return { error: "categoryTaken" };
  }
  if (error) return { error: "failed" };

  const slug = String(formData.get("slug") ?? "").trim();
  const description = normalizePoemBody(String(formData.get("description_am") ?? ""));
  const { data: savedSlug, error: seoError } = await supabase.rpc("set_category_seo", {
    p_category_id: categoryId,
    p_slug: slug || null,
    p_description_am: description || null,
  });
  if (seoError) {
    return { error: "categorySeo" };
  }
  if (savedSlug) pingIndexNow([categoryPath(savedSlug)]);
  publicContentChanged();
  return { success: true };
}

export async function deleteCategory(
  _prevState: CategoryFormState,
  formData: FormData,
): Promise<CategoryFormState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "signInFirst" };
  const { data: profile } = await supabase.from("profiles").select("role").eq(
    "id",
    user.id,
  ).maybeSingle();
  if (!requireModeratorRole(profile?.role)) {
    return { error: "notAllowed" };
  }
  const rateLimitErr = await enforceRateLimit(
    supabase,
    "moderationAction",
    user.id,
  );
  if (rateLimitErr) return { error: rateLimitErr };
  const categoryId = String(formData.get("category_id") ?? "").trim();
  if (!categoryId) return { error: "failed" };
  const { error } = await supabase.rpc("delete_category", {
    p_category_id: categoryId,
  });
  if (error) {
    return {
      error: /still used/i.test(error.message)
        ? "categoryInUse"
        : "failed",
    };
  }
  publicContentChanged();
  return { success: true };
}

// Tags reach the server as a single space-separated string (the hidden input
// inside TagInput) and are stored as a deduplicated text[].
function parseTags(raw: string): string[] | null {
  return parseAndNormalizeTags(raw);
}

// Title, text, tags, and source, cleaned and checked against the same limits as
// the database, so an over-long poem gets a reason instead of "try again".
function parsePoemFields(
  formData: FormData,
  source: string,
):
  | { fields: { title: string; body: string; tags: string[] | null; source: string } }
  | { error: ActionError } {
  const parsed = poemSubmissionSchema.omit({ categoryId: true }).safeParse({
    title: String(formData.get("title") ?? ""),
    body: String(formData.get("body") ?? ""),
    source,
    tags: parseTags(String(formData.get("tags") ?? "")),
  });
  if (!parsed.success) {
    return {
      error: firstIssue(parsed.error),
    };
  }
  return { fields: parsed.data };
}

function proposedPoetError(
  nameAm: string,
  nameEn: string,
  bio: string,
): ActionError | null {
  if (!nameAm) return null;
  const parsed = poetProfileSchema.safeParse({ nameAm, nameEn, bio });
  return parsed.success
    ? null
    : (firstIssue(parsed.error));
}

// Every submission — new or edited — must name a category that actually exists:
// the select is a free choice client-side and poem_submissions.category_id is
// NOT NULL. Shared so both paths report the same plain-language message instead
// of leaking the raw constraint error.
async function validateCategory(
  supabase: Awaited<ReturnType<typeof createClient>>,
  categoryId: string,
): Promise<ActionError | null> {
  if (!categoryId) return "categoryRequired";
  const { data: category } = await supabase
    .from("categories")
    .select("id")
    .eq("id", categoryId)
    .maybeSingle();
  if (!category) return "categoryRequired";
  return null;
}

export async function submitPoem(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "signInFirst" };

  const rateLimitErr = await enforceRateLimit(supabase, "submitPoem", user.id);
  if (rateLimitErr) return { error: rateLimitErr };

  const isOwnSubmission = formData.get("submission_mode") === "own";
  // On the "my own poem" path the attribution is the caller's linked poet
  // record, never an id taken from the form.
  let poetId = String(formData.get("poet_id") ?? "").trim();
  if (isOwnSubmission) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("poet_id")
      .eq("id", user.id)
      .maybeSingle();
    if (!profile?.poet_id) {
      return { error: "profileFirst" };
    }
    poetId = profile.poet_id;
  }
  const proposedNameAm = String(
    formData.get("proposed_poet_name_am") ?? "",
  ).trim();
  const proposedNameEn = String(
    formData.get("proposed_poet_name_en") ?? "",
  ).trim();
  const proposedBio = String(formData.get("proposed_poet_bio") ?? "").trim();
  const categoryId = String(formData.get("category_id") ?? "").trim();
  const sourceInput = String(formData.get("source") ?? "").trim();
  const source = sourceInput || (isOwnSubmission ? "Personal knowledge" : "");

  // Category is mandatory on every submission (poem_submissions.category_id
  // is NOT NULL) — re-validated here so the constraint message never reaches
  // the user raw.
  const categoryError = await validateCategory(supabase, categoryId);
  if (categoryError) return { error: categoryError };

  // Mirror of the poem_submissions_poet_xor check constraint: exactly one
  // of an existing poet OR a proposed new poet.
  if (!poetId && !proposedNameAm) {
    return {
      error:
        "poetMissing",
    };
  }
  if (poetId && proposedNameAm) {
    return {
      error: "poetBoth",
    };
  }
  const parsed = parsePoemFields(formData, source);
  if ("error" in parsed) return { error: parsed.error };
  const { fields } = parsed;
  const proposalError = proposedPoetError(proposedNameAm, proposedNameEn, proposedBio);
  if (proposalError) return { error: proposalError };
  if (poetId) {
    // The poet_id always comes from the search-and-select control, but we
    // re-validate it server-side: it must reference an existing poet row.
    const { data: poet } = await supabase
      .from("poets")
      .select("id")
      .eq("id", poetId)
      .maybeSingle();
    if (!poet) {
      return {
        error:
          "poetGone",
      };
    }
  }

  // Tell the submitter about a repeat before it is sent. They may still send it; a
  // moderator decides. If the check fails, the poem matters more than the warning.
  if (formData.get("send_anyway") !== "1") {
    const { data: repeats } = await supabase.rpc("check_repeats", { p_body: fields.body });
    if (repeats?.length) return { repeats: repeats as PublishedRepeat[] };
  }

  const { error } = await supabase.from("poem_submissions").insert({
    submitted_by: user.id,
    poet_id: poetId || null,
    proposed_poet_name_am: proposedNameAm || null,
    proposed_poet_name_en: proposedNameEn || null,
    proposed_poet_bio: proposedBio || null,
    title: fields.title,
    body: fields.body,
    category_id: categoryId,
    tags: fields.tags,
    source: fields.source,
  });

  if (error) {
    return {
      error: await writeError(
        supabase,
        error,
        "failed",
      ),
    };
  }
  ownDataChanged();
  return { success: true };
}

// ---------------------------------------------------------------------------
// Editing / cancelling a pending submission (used by /my-submissions)
// ---------------------------------------------------------------------------

// Returns the stored row the caller is trying to change, or a user-facing
// reason why they may not. RLS (`poem_submissions_update_own` /
// `_delete_own`) is the real gate — this read only exists so the UI can show a
// readable message instead of a raw "row-level security policy" error.
async function loadOwnPendingSubmission(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  submissionId: string,
): Promise<
  | { ok: true; submission: { id: string; poet_id: string | null } }
  | { ok: false; error: ActionError }
> {
  if (!submissionId) return { ok: false, error: "submissionGone" };

  const { data, error } = await supabase
    .from("poem_submissions")
    .select("id, poet_id, status")
    .eq("id", submissionId)
    .eq("submitted_by", userId)
    .maybeSingle();

  if (error) return { ok: false, error: "failed" };
  if (!data) return { ok: false, error: "submissionGone" };
  if (data.status !== "pending") {
    return {
      ok: false,
      error:
        "alreadyReviewed",
    };
  }
  return { ok: true, submission: { id: data.id, poet_id: data.poet_id } };
}

export async function updateMySubmission(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "signInFirst" };

  const rateLimitErr = await enforceRateLimit(
    supabase,
    "editSubmission",
    user.id,
  );
  if (rateLimitErr) return { error: rateLimitErr };

  const loaded = await loadOwnPendingSubmission(
    supabase,
    user.id,
    String(formData.get("submission_id") ?? "").trim(),
  );
  if (!loaded.ok) return { error: loaded.error };
  const { submission } = loaded;

  const categoryId = String(formData.get("category_id") ?? "").trim();
  const parsed = parsePoemFields(
    formData,
    String(formData.get("source") ?? ""),
  );
  if ("error" in parsed) return { error: parsed.error };
  const { fields } = parsed;
  const categoryError = await validateCategory(supabase, categoryId);
  if (categoryError) return { error: categoryError };

  // An "own poem" submission is attributed to the caller's own linked poet
  // record. On that path the attribution and the fixed "Personal knowledge"
  // source are both locked — exactly as on first submission — so neither is
  // read from the form at all and the stored source is left untouched, even
  // though the form still carries the hidden `source` input.
  const { data: profile } = await supabase
    .from("profiles")
    .select("poet_id")
    .eq("id", user.id)
    .maybeSingle();
  const isOwnPoem = Boolean(submission.poet_id) &&
    submission.poet_id === profile?.poet_id;

  const updates: Record<string, unknown> = {
    title: fields.title,
    body: fields.body,
    category_id: categoryId,
    tags: fields.tags,
  };

  if (!isOwnPoem) {
    // "Another poet's poem": attribution is fully editable, including swapping
    // an existing poet for a newly proposed one (and back again).
    const poetId = String(formData.get("poet_id") ?? "").trim();
    const proposedNameAm = String(
      formData.get("proposed_poet_name_am") ?? "",
    ).trim();
    const proposedNameEn = String(
      formData.get("proposed_poet_name_en") ?? "",
    ).trim();
    const proposedBio = String(formData.get("proposed_poet_bio") ?? "").trim();

    // Mirror of the poem_submissions_poet_xor check constraint: exactly one of
    // an existing poet OR a proposed new poet.
    if (!poetId && !proposedNameAm) {
      return {
        error:
          "poetMissing",
      };
    }
    if (poetId && proposedNameAm) {
      return {
        error:
          "poetBoth",
      };
    }
    const proposalError = proposedPoetError(proposedNameAm, proposedNameEn, proposedBio);
    if (proposalError) return { error: proposalError };
    if (poetId) {
      // The poet_id always comes from the search-and-select control, but we
      // re-validate it server-side: it must reference an existing poet row.
      const { data: poet } = await supabase
        .from("poets")
        .select("id")
        .eq("id", poetId)
        .maybeSingle();
      if (!poet) {
        return {
          error:
            "poetGone",
        };
      }
    }

    // All four attribution fields are always written together, so switching
    // between "existing poet" and "proposed poet" can never leave a stale value
    // behind that would trip the XOR constraint.
    updates.poet_id = poetId || null;
    updates.proposed_poet_name_am = proposedNameAm || null;
    updates.proposed_poet_name_en = proposedNameEn || null;
    updates.proposed_poet_bio = proposedBio || null;
    updates.source = fields.source;
  }

  // `.eq("status", "pending")` sits on top of the RLS USING clause as a
  // belt-and-braces guard: if a moderator approved or rejected the row between
  // the read above and this write, the row is no longer selected and nothing
  // changes. `status` itself is never written, so an edit always leaves the
  // submission 'pending'.
  const { data: updated, error } = await supabase
    .from("poem_submissions")
    .update(updates)
    .eq("id", submission.id)
    .eq("submitted_by", user.id)
    .eq("status", "pending")
    .select("id");

  if (error) {
    return {
      error: mapDbError(
        error,
        "failed",
      ),
    };
  }
  if (!updated || updated.length === 0) {
    return {
      error:
        "alreadyReviewed",
    };
  }

  ownDataChanged();
  return { success: true };
}

export async function cancelMySubmission(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "signInFirst" };

  const rateLimitErr = await enforceRateLimit(
    supabase,
    "cancelSubmission",
    user.id,
  );
  if (rateLimitErr) return { error: rateLimitErr };

  const loaded = await loadOwnPendingSubmission(
    supabase,
    user.id,
    String(formData.get("submission_id") ?? "").trim(),
  );
  if (!loaded.ok) return { error: loaded.error };

  // Hard delete — there is deliberately no "cancelled" status. Authorized by
  // poem_submissions_delete_own (own row AND still pending); the explicit
  // filters turn a policy rejection into a clear message.
  const { data: deleted, error } = await supabase
    .from("poem_submissions")
    .delete()
    .eq("id", loaded.submission.id)
    .eq("submitted_by", user.id)
    .eq("status", "pending")
    .select("id");

  if (error) {
    return { error: mapDbError(error) };
  }
  if (!deleted || deleted.length === 0) {
    return {
      error:
        "alreadyReviewed",
    };
  }

  ownDataChanged();
  return { success: true };
}

function requireModeratorRole(role: string | null | undefined) {
  return (
    role === "moderator" || role === "admin" || role === "super_admin"
  );
}

// What a moderator may change on a pending submission, under the same rules as
// submitters. Used by BOTH "Save edits" and "Approve", so approving publishes
// exactly what the moderator sees in the form.
async function buildEditableUpdates(
  supabase: Awaited<ReturnType<typeof createClient>>,
  formData: FormData,
): Promise<{ updates: Record<string, unknown> } | { error: ActionError }> {
  const state = await submissionState(supabase, String(formData.get("submission_id") ?? ""), {
    title: String(formData.get("seen_title") ?? ""),
    body: String(formData.get("seen_body") ?? ""),
  });
  if (state === "gone") return { error: "alreadyReviewed" };
  if (state === "changed") return { error: "submissionChanged" };

  const parsed = parsePoemFields(formData, String(formData.get("source") ?? ""));
  if ("error" in parsed) return parsed;
  const categoryId = String(formData.get("category_id") ?? "").trim();
  const categoryError = await validateCategory(supabase, categoryId);
  if (categoryError) return { error: categoryError };
  const updates: Record<string, unknown> = { ...parsed.fields, category_id: categoryId };

  // Only proposed-poet cards render these fields. The row has no poet_id, so the
  // name must stay filled in.
  if (formData.has("proposed_poet_name_am")) {
    const poet = poetProfileSchema.safeParse({
      nameAm: String(formData.get("proposed_poet_name_am") ?? ""),
      nameEn: String(formData.get("proposed_poet_name_en") ?? ""),
      bio: String(formData.get("proposed_poet_bio") ?? ""),
    });
    if (!poet.success) return { error: firstIssue(poet.error) };
    updates.proposed_poet_name_am = poet.data.nameAm;
    updates.proposed_poet_name_en = poet.data.nameEn || null;
    updates.proposed_poet_bio = poet.data.bio || null;
  }
  return { updates };
}

export async function approveSubmission(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "signInFirst" };

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  if (!requireModeratorRole(profile?.role)) {
    return { error: "notAllowed" };
  }

  const rateLimitErr = await enforceRateLimit(
    supabase,
    "moderationAction",
    user.id,
  );
  if (rateLimitErr) return { error: rateLimitErr };

  const submissionId = formData.get("submission_id");
  const attribution = formData.get("attribution_status");
  const rawPoetId = String(formData.get("poet_id") ?? "").trim();
  if (typeof submissionId !== "string" || !submissionId) {
    return { error: "alreadyReviewed" };
  }
  if (attribution !== "community" && attribution !== "verified") {
    return { error: "failed" };
  }

  // Publish what the form shows: persist the moderator's inline edits on
  // the submission BEFORE promoting it into poems.
  const edits = await buildEditableUpdates(supabase, formData);
  if ("error" in edits) return edits;
  const { data: saved, error: saveError } = await supabase
    .from("poem_submissions")
    .update(edits.updates)
    .eq("id", submissionId)
    .eq("status", "pending")
    .select("id");
  if (saveError) {
    return { error: mapDbError(saveError) };
  }
  if (!saved?.length) return { error: "alreadyReviewed" };

  // p_poet_id: the moderator's resolved poet — the submission's own poet,
  // a fuzzy-matched existing poet, or null to create the proposed poet.
  const { data: poemId, error } = await supabase.rpc("approve_poem_submission", {
    p_submission_id: submissionId,
    p_attribution_status: attribution,
    p_poet_id: rawPoetId || null,
  });
  if (error) {
    return { error: mapDbError(error, "alreadyReviewed") };
  }

  // The moderator recognised this as a copy of a poem that is already here:
  // it is published, and search engines are pointed to the original.
  const originalId = String(formData.get("duplicate_of") ?? "");
  if (isUuid(originalId)) {
    const { error: duplicateError } = await supabase.rpc("mark_poem_duplicate", {
      p_poem_id: poemId,
      p_canonical_poem_id: originalId,
    });
    if (duplicateError) {
      logSecurityEvent("server_error", { route: "mark_poem_duplicate", code: duplicateError.code });
    }
  } else {
    // Published although it looks like others: the moderator has seen them, so the pairs
    // need no second decision on /moderate/repeats.
    const shown = String(formData.get("shown_repeats") ?? "").split(",").filter(isUuid);
    if (shown.length > 0) {
      await supabase.rpc("dismiss_repeats", { p_poem_id: poemId, p_other_ids: shown });
    }
  }

  pingIndexNow(await publicPathsOfPoems(supabase, { id: poemId }));
  publicContentChanged();
  return { success: true };
}

export async function rejectSubmission(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "signInFirst" };

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  if (!requireModeratorRole(profile?.role)) {
    return { error: "notAllowed" };
  }

  const rateLimitErr = await enforceRateLimit(
    supabase,
    "moderationAction",
    user.id,
  );
  if (rateLimitErr) return { error: rateLimitErr };

  const submissionId = formData.get("submission_id");
  const parsedReason = rejectionReasonSchema.safeParse(
    String(formData.get("rejection_reason") ?? ""),
  );
  if (typeof submissionId !== "string" || !submissionId) {
    return { error: "alreadyReviewed" };
  }
  if (!parsedReason.success) {
    return { error: firstIssue(parsedReason.error) };
  }
  const reason = parsedReason.data;

  // Only while pending: a second moderator, or a tab left open, must not turn
  // a published submission into a rejected one.
  const { data: rejected, error } = await supabase
    .from("poem_submissions")
    .update({
      status: "rejected",
      rejection_reason: reason,
      reviewed_by: user.id,
    })
    .eq("id", submissionId)
    .eq("status", "pending")
    .select("id");
  if (error) {
    return { error: mapDbError(error, "alreadyReviewed") };
  }
  if (!rejected?.length) return { error: "alreadyReviewed" };

  ownDataChanged();
  return { success: true };
}

export async function updateSubmission(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "signInFirst" };

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  if (!requireModeratorRole(profile?.role)) {
    return { error: "notAllowed" };
  }

  const rateLimitErr = await enforceRateLimit(
    supabase,
    "moderationAction",
    user.id,
  );
  if (rateLimitErr) return { error: rateLimitErr };

  const submissionId = formData.get("submission_id");
  if (typeof submissionId !== "string" || !submissionId) {
    return { error: "alreadyReviewed" };
  }

  const edits = await buildEditableUpdates(supabase, formData);
  if ("error" in edits) return edits;

  const { data: updated, error } = await supabase
    .from("poem_submissions")
    .update(edits.updates)
    .eq("id", submissionId)
    .eq("status", "pending")
    .select("id");
  if (error) {
    return { error: mapDbError(error) };
  }
  if (!updated?.length) return { error: "alreadyReviewed" };

  ownDataChanged();
  return { success: true };
}

export async function markReportDisputed(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "signInFirst" };

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  if (!requireModeratorRole(profile?.role)) {
    return { error: "notAllowed" };
  }

  const rateLimitErr = await enforceRateLimit(
    supabase,
    "moderationAction",
    user.id,
  );
  if (rateLimitErr) return { error: rateLimitErr };

  const reportId = formData.get("report_id");
  if (typeof reportId !== "string" || !reportId) {
    return { error: "reportResolved" };
  }

  const { data: report, error: fetchError } = await supabase
    .from("reports")
    .select("id, poem_id, status")
    .eq("id", reportId)
    .single();
  if (fetchError || !report) {
    return { error: "reportResolved" };
  }
  if (report.status !== "open") {
    return { error: "reportResolved" };
  }

  const { data: poem, error: poemFetchError } = await supabase
    .from("poems")
    .select("id, attribution_status")
    .eq("id", report.poem_id)
    .maybeSingle();
  if (poemFetchError || !poem) {
    return { error: "poemGone" };
  }
  if (poem.attribution_status === "disputed") {
    return { error: "alreadyDisputed" };
  }

  const former = poem.attribution_status; // 'verified' | 'community'

  const { error: disputeError } = await supabase
    .from("poems")
    .update({ attribution_status: "disputed" })
    .eq("id", poem.id);
  if (disputeError) {
    return {
      error: mapDbError(disputeError),
    };
  }

  // Stamp every open report on this poem so any of its cards can later
  // republish with the correct former tag.
  await supabase
    .from("reports")
    .update({ former_attribution_status: former })
    .eq("poem_id", poem.id)
    .eq("status", "open");

  publicContentChanged();
  return { success: true };
}

/** Shared by the report actions that are one database function. */
async function decideReport(
  formData: FormData,
  decide: (
    supabase: Awaited<ReturnType<typeof createClient>>,
    report: { id: string; poem_id: string },
  ) => PromiseLike<{ error: { code?: string; message?: string } | null }>,
): Promise<FormState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "signInFirst" };
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  if (!requireModeratorRole(profile?.role)) return { error: "notAllowed" };
  const rateLimitErr = await enforceRateLimit(supabase, "moderationAction", user.id);
  if (rateLimitErr) return { error: rateLimitErr };

  const reportId = String(formData.get("report_id") ?? "");
  const { data: report } = isUuid(reportId)
    ? await supabase.from("reports").select("id, poem_id").eq("id", reportId).eq("status", "open").maybeSingle()
    : { data: null };
  if (!report) return { error: "reportResolved" };

  const { error } = await decide(supabase, report);
  if (error?.code === "P0002") return { error: "reportResolved" };
  if (error?.code === "22023") return { error: "alreadyDisputed" };
  if (error) return { error: mapDbError(error) };
  publicContentChanged();
  return { success: true };
}

/** Ends a dispute: the former tag returns and all open reports of the poem close. */
export async function republishDisputedPoem(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  return decideReport(formData, (supabase, report) =>
    supabase.rpc("republish_poem", { p_poem_id: report.poem_id }),
  );
}

/** Closes a report that needs no change to the poem. */
export async function dismissReport(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  return decideReport(formData, (supabase, report) =>
    supabase.rpc("resolve_report", { p_report_id: report.id }),
  );
}

export async function reportPoem(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "signInFirst" };

  const rateLimitErr = await enforceRateLimit(supabase, "reportPoem", user.id);
  if (rateLimitErr) return { error: rateLimitErr };

  const parsedReport = reportSchema.safeParse({
    poemId: String(formData.get("poem_id") ?? "").trim(),
    reason: String(formData.get("reason") ?? ""),
  });
  if (!parsedReport.success) {
    return {
      error: firstIssue(parsedReport.error),
    };
  }
  const { poemId, reason } = parsedReport.data;

  const { data: poem } = await supabase
    .from("poems")
    .select("id")
    .eq("id", poemId)
    .maybeSingle();
  if (!poem) return { error: "poemGone" };

  // Cross-session dedup is enforced by a partial unique index on
  // reports(poem_id, reported_by) where status = 'open'; a duplicate lands
  // here as a 23505 unique violation.
  const { error } = await supabase.from("reports").insert({
    poem_id: poemId,
    reported_by: user.id,
    reason,
  });

  if (error) {
    if (error.code === "23505") {
      return { error: "alreadyReported" };
    }
    if (error.code === "23503") return { error: "poemGone" };
    return {
      error: await writeError(
        supabase,
        error,
        "failed",
      ),
    };
  }
  ownDataChanged();
  return { success: true };
}

// Withdraw your own OPEN report on a poem — the "Cancel report" action next to
// the "already reported" note on /poems/[id]. Hard delete: there is deliberately
// no "cancelled" status, so a reporter who changes their mind simply files a
// new report (the partial unique index reports_open_poem_reporter_key only ever
// blocks a second OPEN report).
export async function cancelMyReport(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "signInFirst" };

  const rateLimitErr = await enforceRateLimit(
    supabase,
    "cancelReport",
    user.id,
  );
  if (rateLimitErr) return { error: rateLimitErr };

  const poemId = String(formData.get("poem_id") ?? "").trim();
  if (!poemId) return { error: "poemGone" };

  // Authorized by reports_delete_own_open (own row AND still open); the explicit
  // filters turn a policy rejection into a clear message — if a moderator
  // resolved the report first, the row is no longer deletable by this user.
  const { data: deleted, error } = await supabase
    .from("reports")
    .delete()
    .eq("poem_id", poemId)
    .eq("reported_by", user.id)
    .eq("status", "open")
    .select("id");

  if (error) {
    return { error: mapDbError(error) };
  }
  if (!deleted || deleted.length === 0) {
    return {
      error:
        "reportResolved",
    };
  }

  ownDataChanged();
  return { success: true };
}

// Only allow same-app relative paths as redirect targets.
function internalPath(value: string | null | undefined): string | null {
  if (!value) return null;
  const safe = safeRedirectPath(value, "");
  return safe || null;
}

export async function savePoetProfile(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "signInFirst" };

  const rateLimitErr = await enforceRateLimit(
    supabase,
    "profileUpdate",
    user.id,
  );
  if (rateLimitErr) return { error: rateLimitErr };

  const nameAm = String(formData.get("name_am") ?? "").trim();
  const nameEn = String(formData.get("name_en") ?? "").trim();
  const bio = String(formData.get("bio") ?? "").trim();

  if (!nameAm) return { error: "poetNameRequired" };

  const birthYearRaw = String(formData.get("birth_year") ?? "").trim();
  let birthYear: number | null = null;
  if (birthYearRaw) {
    const n = Number(birthYearRaw);
    if (!Number.isInteger(n) || n < 1000 || n > currentEcYear()) {
      return { error: "birthYear" };
    }
    // The user inputs an Ethiopian calendar (EC) year. Convert it to a single
    // Gregorian year integer (GC = EC + 8) for database storage.
    birthYear = ecToGc(n);
  }

  const { data: poetId, error } = await supabase.rpc("upsert_my_poet_profile", {
    p_name_am: nameAm,
    p_name_en: nameEn || null,
    p_birth_year: birthYear,
    p_bio: bio || null,
  });
  if (error) {
    return {
      error: await writeError(supabase, error, "failed"),
    };
  }
  if (!poetId) {
    return { error: "failed" };
  }

  // A poet without published poems has no page worth announcing.
  const { data: poetPage } = await supabase
    .from("poets")
    .select("slug, poems(id)")
    .eq("id", poetId)
    .limit(1, { referencedTable: "poems" })
    .maybeSingle();
  if (poetPage?.poems.length) pingIndexNow([poetPath(poetPage.slug)]);
  publicContentChanged();

  // Redirect-after-save: explicit ?redirect= target wins, then the page
  // the user came from, then home. (Account settings don't route through
  // this action, so they never trigger this.)
  const target = internalPath(String(formData.get("redirect_to") ?? "")) ??
    internalPath(String(formData.get("came_from") ?? "")) ??
    "/home";
  redirect(target);
}

export type AccountFormState = {
  error?: ActionError;
  success?: boolean;
  needsCode?: boolean;
};

export async function changeEmail(
  _prevState: AccountFormState,
  formData: FormData,
): Promise<AccountFormState> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "signInFirst" };

  const rateLimitErr = await enforceRateLimit(
    supabase,
    "accountChange",
    user.id,
  );
  if (rateLimitErr) return { error: rateLimitErr };

  const email = String(formData.get("email") ?? "").trim();
  if (!email) return { error: "emailInvalid" };

  // Relies on Supabase's built-in secure email change: confirmation links
  // go to BOTH the current and the new address.
  const { error } = await supabase.auth.updateUser({ email });
  if (error) return { error: humanAuthError(error) };

  return {
    success: true,
  };
}

// INTERIM simple password change: current + new password, no email step.
// The emailed-code verification flow (signInWithOtp → verifyOtp → update)
// is intentionally deferred until the project has a domain + custom SMTP;
// restore it then (see git history / AGENTS.md note).
export async function changePassword(
  _prevState: AccountFormState,
  formData: FormData,
): Promise<AccountFormState> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "signInFirst" };

  const rateLimitErr = await enforceRateLimit(
    supabase,
    "accountChange",
    user.id,
  );
  if (rateLimitErr) return { error: rateLimitErr };

  const password = String(formData.get("password") ?? "");
  if (!password) return { error: "passwordRequired" };

  // "Require current password when updating" is enabled in Supabase Auth,
  // so updateUser fails without it.
  const currentPassword = String(formData.get("current_password") ?? "");

  const { error } = await supabase.auth.updateUser({
    password,
    ...(currentPassword ? { current_password: currentPassword } : {}),
  });
  if (error) return { error: humanAuthError(error) };

  sendPasswordChangedEmail(user);
  return { success: true };
}

export async function requestPasswordReset(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const supabase = await createClient();
  const ip = await getClientIp();
  const rateLimitErr = await enforceRateLimit(supabase, "passwordReset", ip);
  if (rateLimitErr) return { error: rateLimitErr };

  const parsed = emailSchema.safeParse(String(formData.get("email") ?? ""));
  if (!parsed.success) {
    return { error: firstIssue(parsed.error) };
  }

  const captchaToken = String(formData.get("captcha_token") ?? "").trim();
  if (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY && !captchaToken) return { error: "captcha" };

  // Counted for every address, with or without an account, so saying it reveals nothing.
  const tooMany =
    (await enforceRateLimit(supabase, "passwordResetPause", parsed.data)) ??
    (await enforceRateLimit(supabase, "passwordResetEmail", parsed.data));
  if (tooMany) return { error: tooMany };

  const redirectTo = `${getSiteUrl()}/auth/callback?next=/reset-password`;

  // Success is neutral, so that nobody can find out which addresses have an account.
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data, {
    redirectTo,
    ...(captchaToken ? { captchaToken } : {}),
  });
  if (error) {
    logSecurityEvent("auth_password_reset_requested", {
      route: "forgot-password",
      code: (error as { code?: string }).code,
    });
    // This one is the same for every address, and nothing was sent.
    if ((error as { code?: string }).code === "captcha_failed") return { error: "captcha" };
  } else {
    logSecurityEvent("auth_password_reset_requested", {
      route: "forgot-password",
    });
  }
  return { success: true };
}

export async function completePasswordReset(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "linkExpired" };
  }
  // Being signed in is not enough: that would skip the current password.
  const cookieStore = await cookies();
  if (cookieStore.get(RECOVERY_COOKIE)?.value !== user.id) return { error: "linkExpired" };

  const password = String(formData.get("password") ?? "");
  if (password.length < 8) {
    return { error: "passwordShort:8" };
  }

  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: mapAuthError(error) };

  sendPasswordChangedEmail(user);
  // One link, one new password.
  cookieStore.delete(RECOVERY_COOKIE);
  // The link signed the reader in, so the confirmation is on their profile.
  redirect("/profile?notice=passwordReset");
}

export async function exportMyData(): Promise<{
  ok: boolean;
  data?: unknown;
  error?: ActionError;
}> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "signInFirst" };

  const rateLimitErr = await enforceRateLimit(
    supabase,
    "accountExport",
    user.id,
  );
  if (rateLimitErr) return { ok: false, error: rateLimitErr };

  const { data, error } = await supabase.rpc("export_my_data");
  if (error) {
    return { ok: false, error: mapDbError(error, "failed") };
  }
  return { ok: true, data };
}

export async function deleteMyAccount(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "signInFirst" };

  const rateLimitErr = await enforceRateLimit(
    supabase,
    "accountDelete",
    user.id,
  );
  if (rateLimitErr) return { error: rateLimitErr };

  const confirmation = normalizePoemBody(String(formData.get("confirm") ?? ""));
  if (confirmation !== "DELETE") {
    return { error: "typeDelete" };
  }

  const { error } = await supabase.rpc("delete_my_account");
  if (error) {
    return {
      error: mapDbError(
        error,
        "staffAccount",
      ),
    };
  }

  logSecurityEvent("account_deleted", { actorId: user.id, route: "profile" });
  await supabase.auth.signOut();
  publicContentChanged();
  redirect("/");
}
