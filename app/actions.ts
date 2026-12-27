"use server";

import { ownDataChanged, publicContentChanged } from "@/lib/public/revalidate";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { currentEcYear, ecToGc } from "@/lib/calendar";
import { containsFilter } from "@/lib/postgrest";
import { getSiteUrl } from "@/lib/env";
import { safeRedirectPath } from "@/lib/safe-redirect";
import { mapAuthError, mapDbError } from "@/lib/errors";
import { logSecurityEvent } from "@/lib/logger";
import { sendSignInEmail } from "@/lib/sign-in-email";
import { firstRelation } from "@/lib/relations";
import { pingIndexNow } from "@/lib/seo/indexnow";
import { categoryPath, isUuid, poemPath, poetPath } from "@/lib/seo/urls";
import {
  emailSchema,
  normalizeLineText,
  normalizePoemBody,
  poemSubmissionSchema,
  poetProfileSchema,
  parseAndNormalizeTags,
  rejectionReasonSchema,
  reportSchema,
  searchQuerySchema,
} from "@/lib/validation";
import {
  checkRateLimit,
  formatRateLimitMessage,
  getClientIp,
  type RateLimitName,
} from "@/lib/rate-limit";

async function enforceRateLimit(
  supabase: Awaited<ReturnType<typeof createClient>>,
  name: RateLimitName,
  identifier: string,
): Promise<string | null> {
  const result = await checkRateLimit(supabase, name, identifier);
  if (!result.allowed) {
    logSecurityEvent("rate_limit_hit", { actorId: identifier, reason: name });
    return formatRateLimitMessage(result.retryAfterSeconds);
  }
  return null;
}

function humanAuthError(
  error: { code?: string; message?: string } | null | undefined,
): string {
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
  params: { error?: string; message?: string; next: string | null },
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
    redirect(authUrl("/login", { error: formatRateLimitMessage(retryAfter), next }));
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

  sendSignInEmail(signInData.user);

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
    redirect(authUrl("/signup", { error: "User already registered.", next }));
  }

  if (signUpData.session === null) {
    // Email confirmation is enabled: the profile row is created by the
    // on_auth_user_created trigger when the user confirms, so just tell
    // them to check their inbox.
    redirect(
      authUrl("/login", {
        message:
          "Account created. Check your email to confirm before logging in.",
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
): Promise<{ favorited: boolean; favoriteCount?: number; error?: string }> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { favorited: false, error: "You must be logged in." };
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
        error: "Could not remove favorite. Please try again.",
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
    return {
      favorited: false,
      error: "Could not add favorite. Please try again.",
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

export type PoetResult = {
  id: string;
  /** Only search results carry it. */
  slug?: string;
  name_am: string;
  name_en: string | null;
};

export async function searchPoets(
  query: string,
): Promise<PoetResult[]> {
  const supabase = await createClient();
  const trimmed = searchQuerySchema.safeParse(query).success
    ? normalizeLineText(query)
    : "";
  if (!trimmed) return [];

  const ip = await getClientIp();
  const limit = await checkRateLimit(supabase, "search", ip);
  if (!limit.allowed) return [];

  const { data } = await supabase
    .from("poets")
    .select("id, slug, name_am, name_en")
    .or(containsFilter(["name_am", "name_en"], trimmed))
    .order("name_am")
    .limit(8);

  return (data ?? []).map((p) => ({
    id: p.id,
    slug: p.slug,
    name_am: p.name_am,
    name_en: p.name_en ?? null,
  }));
}

export type UniversalPoemResult = {
  id: string;
  number: number;
  slug: string;
  title: string;
  body: string;
  category_id: string | null;
  category_name_am: string | null;
  category_name_en: string | null;
  tags: string[] | null;
  attribution_status: string;
  poet_name_am: string;
  poet_name_en: string | null;
};

function normalizePoemResults(rows: unknown[]): UniversalPoemResult[] {
  return rows.map((row) => {
    const poem = row as Record<string, unknown>;
    const poet = poem.poets as
      | { name_am?: string; name_en?: string | null }
      | { name_am?: string; name_en?: string | null }[]
      | null
      | undefined;
    const relatedPoet = Array.isArray(poet) ? poet[0] : poet;
    const category = poem.categories as
      | { name_am?: string | null; name_en?: string | null }
      | { name_am?: string | null; name_en?: string | null }[]
      | null
      | undefined;
    const relatedCategory = Array.isArray(category) ? category[0] : category;
    return {
      id: String(poem.id),
      number: Number(poem.poem_number),
      slug: String(poem.slug ?? ""),
      title: String(poem.title ?? ""),
      body: String(poem.body ?? ""),
      category_id: typeof poem.category_id === "string"
        ? poem.category_id
        : null,
      category_name_am: typeof poem.category_name_am === "string"
        ? poem.category_name_am
        : relatedCategory?.name_am ?? null,
      category_name_en: typeof poem.category_name_en === "string"
        ? poem.category_name_en
        : relatedCategory?.name_en ?? null,
      tags: Array.isArray(poem.tags) ? (poem.tags as string[]) : null,
      attribution_status: String(poem.attribution_status ?? "community"),
      poet_name_am: String(poem.poet_name_am ?? relatedPoet?.name_am ?? ""),
      poet_name_en: (poem.poet_name_en as string | null | undefined) ??
        relatedPoet?.name_en ??
        null,
    };
  });
}

export async function searchPoems(
  query: string,
  category?: string,
): Promise<UniversalPoemResult[]> {
  const supabase = await createClient();
  const trimmed = searchQuerySchema.safeParse(query).success
    ? normalizeLineText(query)
    : "";
  const selectedCategory = category?.trim();
  if (!trimmed && !selectedCategory) return [];

  const ip = await getClientIp();
  const limit = await checkRateLimit(supabase, "search", ip);
  if (!limit.allowed) return [];

  if (!selectedCategory) {
    const rpcResult = await supabase.rpc("search_poems", {
      p_query: trimmed,
      p_limit: 30,
    });
    if (!rpcResult.error && rpcResult.data && rpcResult.data.length > 0) {
      return normalizePoemResults(rpcResult.data);
    }
  }

  let queryBuilder = supabase
    .from("poems")
    .select(
      "id, poem_number, slug, title, body, category_id, categories(name_am, name_en), tags, attribution_status, poets(name_am, name_en)",
    )
    .neq("attribution_status", "disputed")
    .order("created_at", { ascending: false });
  if (trimmed) {
    queryBuilder = queryBuilder.or(containsFilter(["title", "body"], trimmed));
  }
  if (selectedCategory) {
    queryBuilder = queryBuilder.eq("category_id", selectedCategory);
  }
  const { data } = await queryBuilder.limit(50);

  const needle = trimmed.toLocaleLowerCase();
  return normalizePoemResults(data ?? []).filter((poem) =>
    !needle ||
    [
      poem.title,
      poem.body,
      poem.category_name_am,
      poem.category_name_en,
      ...(poem.tags ?? []),
      poem.poet_name_am,
      poem.poet_name_en,
    ].filter(Boolean).join(" ").toLocaleLowerCase().includes(needle)
  );
}

export type FormState = { error?: string; success?: boolean };

export type CategoryFormState = { error?: string; success?: string };

export async function createCategory(
  _prevState: CategoryFormState,
  formData: FormData,
): Promise<CategoryFormState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "You must be logged in." };

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  if (!requireModeratorRole(profile?.role)) {
    return { error: "You are not authorized to add categories." };
  }

  const rateLimitErr = await enforceRateLimit(
    supabase,
    "moderationAction",
    user.id,
  );
  if (rateLimitErr) return { error: rateLimitErr };

  const nameAm = String(formData.get("name_am") ?? "").trim();
  const nameEn = String(formData.get("name_en") ?? "").trim();
  if (!nameAm || !nameEn) return { error: "Both category names are required." };

  const { error } = await supabase.from("categories").insert({
    name_am: nameAm,
    name_en: nameEn,
    created_by: user.id,
  });
  if (error?.code === "23505") {
    return { error: "That category already exists." };
  }
  if (error) return { error: "Could not add category." };
  publicContentChanged();
  return { success: "Category added." };
}

export async function updateCategory(
  _prevState: CategoryFormState,
  formData: FormData,
): Promise<CategoryFormState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "You must be logged in." };

  const { data: profile } = await supabase.from("profiles").select("role").eq(
    "id",
    user.id,
  ).maybeSingle();
  if (!requireModeratorRole(profile?.role)) {
    return { error: "You are not authorized to edit categories." };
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
    return { error: "Both category names are required." };
  }

  const { error } = await supabase.rpc("update_category", {
    p_category_id: categoryId,
    p_name_am: nameAm,
    p_name_en: nameEn,
  });
  if (error?.code === "23505") {
    return { error: "That category name already exists." };
  }
  if (error) return { error: "Could not update category." };

  const slug = String(formData.get("slug") ?? "").trim();
  const description = normalizePoemBody(String(formData.get("description_am") ?? ""));
  const { data: savedSlug, error: seoError } = await supabase.rpc("set_category_seo", {
    p_category_id: categoryId,
    p_slug: slug || null,
    p_description_am: description || null,
  });
  if (seoError) {
    return { error: "The names were saved, but not the web address or description. The address may already be in use." };
  }
  if (savedSlug) pingIndexNow([categoryPath(savedSlug)]);
  publicContentChanged();
  return { success: "Category updated." };
}

export async function deleteCategory(
  _prevState: CategoryFormState,
  formData: FormData,
): Promise<CategoryFormState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "You must be logged in." };
  const { data: profile } = await supabase.from("profiles").select("role").eq(
    "id",
    user.id,
  ).maybeSingle();
  if (!requireModeratorRole(profile?.role)) {
    return { error: "You are not authorized to delete categories." };
  }
  const rateLimitErr = await enforceRateLimit(
    supabase,
    "moderationAction",
    user.id,
  );
  if (rateLimitErr) return { error: rateLimitErr };
  const categoryId = String(formData.get("category_id") ?? "").trim();
  if (!categoryId) return { error: "Missing category." };
  const { error } = await supabase.rpc("delete_category", {
    p_category_id: categoryId,
  });
  if (error) {
    return {
      error: /still used/i.test(error.message)
        ? "This category is still used by a poem or submission, so it cannot be deleted."
        : "Could not delete category.",
    };
  }
  publicContentChanged();
  return { success: "Category deleted." };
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
  | { error: string } {
  const parsed = poemSubmissionSchema.omit({ categoryId: true }).safeParse({
    title: String(formData.get("title") ?? ""),
    body: String(formData.get("body") ?? ""),
    source,
    tags: parseTags(String(formData.get("tags") ?? "")),
  });
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Please check the poem details.",
    };
  }
  return { fields: parsed.data };
}

function proposedPoetError(
  nameAm: string,
  nameEn: string,
  bio: string,
): string | null {
  if (!nameAm) return null;
  const parsed = poetProfileSchema.safeParse({ nameAm, nameEn, bio });
  return parsed.success
    ? null
    : (parsed.error.issues[0]?.message ?? "Please check the poet details.");
}

// Every submission — new or edited — must name a category that actually exists:
// the select is a free choice client-side and poem_submissions.category_id is
// NOT NULL. Shared so both paths report the same plain-language message instead
// of leaking the raw constraint error.
async function validateCategory(
  supabase: Awaited<ReturnType<typeof createClient>>,
  categoryId: string,
): Promise<string | null> {
  if (!categoryId) return "Please choose a category for this poem.";
  const { data: category } = await supabase
    .from("categories")
    .select("id")
    .eq("id", categoryId)
    .maybeSingle();
  if (!category) return "Please choose a category from the list.";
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
  if (!user) return { error: "You must be logged in." };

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
      return { error: "Please set up your poet profile first." };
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
        "Please select an existing poet, or add new poet details below the search box.",
    };
  }
  if (poetId && proposedNameAm) {
    return {
      error: "Either select an existing poet or propose a new one — not both.",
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
          "Selected poet no longer exists. Please pick one from the list again.",
      };
    }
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
      error: mapDbError(
        error,
        "Could not submit your poem. Please try again.",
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
  | { ok: false; error: string }
> {
  if (!submissionId) return { ok: false, error: "Missing submission." };

  const { data, error } = await supabase
    .from("poem_submissions")
    .select("id, poet_id, status")
    .eq("id", submissionId)
    .eq("submitted_by", userId)
    .maybeSingle();

  if (error) return { ok: false, error: "Could not load this submission." };
  if (!data) return { ok: false, error: "This submission no longer exists." };
  if (data.status !== "pending") {
    return {
      ok: false,
      error:
        "This submission can no longer be changed — a moderator has already reviewed it.",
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
  if (!user) return { error: "You must be logged in." };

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
          "Please select an existing poet, or add new poet details below the search box.",
      };
    }
    if (poetId && proposedNameAm) {
      return {
        error:
          "Either select an existing poet or propose a new one — not both.",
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
            "Selected poet no longer exists. Please pick one from the list again.",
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
        "Could not save your changes. Please try again.",
      ),
    };
  }
  if (!updated || updated.length === 0) {
    return {
      error:
        "This submission can no longer be changed — a moderator has already reviewed it.",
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
  if (!user) return { error: "You must be logged in." };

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
    return { error: error.message || "Could not cancel this submission." };
  }
  if (!deleted || deleted.length === 0) {
    return {
      error:
        "This submission can no longer be cancelled — a moderator has already reviewed it.",
    };
  }

  ownDataChanged();
  return { success: true };
}

const ALREADY_REVIEWED =
  "This submission has already been reviewed or withdrawn. Refresh the page to see the current queue.";

function requireModeratorRole(role: string | null | undefined) {
  return (
    role === "moderator" || role === "admin" || role === "super_admin"
  );
}

// Shared parsing/validation for the inline-editable fields on a pending
// submission card. Used by BOTH "Save edits" and "Approve", so approving
// publishes exactly what the moderator sees in the form.
function buildEditableUpdates(formData: FormData): {
  updates?: Record<string, unknown>;
  error?: string;
} {
  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "");
  const categoryId = String(formData.get("category_id") ?? "").trim();
  const tagsRaw = String(formData.get("tags") ?? "").trim();
  const source = String(formData.get("source") ?? "").trim();

  if (!title) return { error: "Title is required." };
  if (!body.trim()) return { error: "Poem text is required." };
  if (!source) return { error: "Source is required." };
  // poem_submissions.category_id is NOT NULL — the moderator review form shows
  // the submission's current category, so this only fires if it was cleared.
  if (!categoryId) return { error: "Category is required." };

  const updates: Record<string, unknown> = {
    title,
    body,
    category_id: categoryId,
    tags: parseTags(tagsRaw),
    source,
  };

  // Only proposed-poet cards render these fields; when present, keep the
  // XOR constraint intact (this row has poet_id null, so name_am must
  // stay non-empty).
  const proposedNameAmRaw = formData.get("proposed_poet_name_am");
  if (proposedNameAmRaw !== null) {
    const proposedNameAm = String(proposedNameAmRaw).trim();
    if (!proposedNameAm) {
      return { error: "Proposed poet name (Amharic) is required." };
    }
    updates.proposed_poet_name_am = proposedNameAm;
    updates.proposed_poet_name_en =
      String(formData.get("proposed_poet_name_en") ?? "").trim() || null;
    updates.proposed_poet_bio =
      String(formData.get("proposed_poet_bio") ?? "").trim() || null;
  }

  return { updates };
}

/** The public addresses that change with a poem: its own, its poet's, its category's. */
async function publicPathsOfPoem(
  supabase: Awaited<ReturnType<typeof createClient>>,
  poemId: string,
): Promise<string[]> {
  const { data } = await supabase
    .from("poems")
    .select("poem_number, slug, poets(slug), categories(slug)")
    .eq("id", poemId)
    .maybeSingle();
  if (!data) return [];
  const poet = firstRelation<{ slug: string }>(data.poets);
  const category = firstRelation<{ slug: string }>(data.categories);
  return [
    poemPath({ number: data.poem_number, slug: data.slug }),
    ...(poet ? [poetPath(poet.slug)] : []),
    ...(category ? [categoryPath(category.slug)] : []),
  ];
}

export async function approveSubmission(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "You must be logged in." };

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  if (!requireModeratorRole(profile?.role)) {
    return { error: "You are not authorized to moderate." };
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
    return { error: "Missing submission id." };
  }
  if (attribution !== "community" && attribution !== "verified") {
    return { error: "Invalid attribution status." };
  }

  // Publish what the form shows: persist the moderator's inline edits on
  // the submission BEFORE promoting it into poems.
  const { updates, error: parseError } = buildEditableUpdates(formData);
  if (parseError || !updates) {
    return { error: parseError ?? "Invalid input." };
  }
  const { data: saved, error: saveError } = await supabase
    .from("poem_submissions")
    .update(updates)
    .eq("id", submissionId)
    .eq("status", "pending")
    .select("id");
  if (saveError) {
    return { error: `Could not save your edits: ${saveError.message}` };
  }
  if (!saved?.length) return { error: ALREADY_REVIEWED };

  // p_poet_id: the moderator's resolved poet — the submission's own poet,
  // a fuzzy-matched existing poet, or null to create the proposed poet.
  const { data: poemId, error } = await supabase.rpc("approve_poem_submission", {
    p_submission_id: submissionId,
    p_attribution_status: attribution,
    p_poet_id: rawPoetId || null,
  });
  if (error) {
    return { error: `Could not approve: ${error.message}` };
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
  }

  pingIndexNow(await publicPathsOfPoem(supabase, poemId));
  publicContentChanged();
  return { success: true };
}

export async function rejectSubmission(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "You must be logged in." };

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  if (!requireModeratorRole(profile?.role)) {
    return { error: "You are not authorized to moderate." };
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
    return { error: "Missing submission id." };
  }
  if (!parsedReason.success) {
    return { error: parsedReason.error.issues[0]?.message ?? "A rejection reason is required." };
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
    return { error: `Could not reject: ${error.message}` };
  }
  if (!rejected?.length) return { error: ALREADY_REVIEWED };

  ownDataChanged();
  return { success: true };
}

export async function updateSubmission(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "You must be logged in." };

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  if (!requireModeratorRole(profile?.role)) {
    return { error: "You are not authorized to moderate." };
  }

  const rateLimitErr = await enforceRateLimit(
    supabase,
    "moderationAction",
    user.id,
  );
  if (rateLimitErr) return { error: rateLimitErr };

  const submissionId = formData.get("submission_id");
  if (typeof submissionId !== "string" || !submissionId) {
    return { error: "Missing submission id." };
  }

  const { updates, error: parseError } = buildEditableUpdates(formData);
  if (parseError || !updates) {
    return { error: parseError ?? "Invalid input." };
  }

  const { data: updated, error } = await supabase
    .from("poem_submissions")
    .update(updates)
    .eq("id", submissionId)
    .eq("status", "pending")
    .select("id");
  if (error) {
    return { error: `Could not save edits: ${error.message}` };
  }
  if (!updated?.length) return { error: ALREADY_REVIEWED };

  ownDataChanged();
  return { success: true };
}

export async function markReportDisputed(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "You must be logged in." };

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  if (!requireModeratorRole(profile?.role)) {
    return { error: "You are not authorized to moderate." };
  }

  const rateLimitErr = await enforceRateLimit(
    supabase,
    "moderationAction",
    user.id,
  );
  if (rateLimitErr) return { error: rateLimitErr };

  const reportId = formData.get("report_id");
  if (typeof reportId !== "string" || !reportId) {
    return { error: "Missing report id." };
  }

  const { data: report, error: fetchError } = await supabase
    .from("reports")
    .select("id, poem_id, status")
    .eq("id", reportId)
    .single();
  if (fetchError || !report) {
    return { error: "Could not find that report." };
  }
  if (report.status !== "open") {
    return { error: "This report has already been resolved." };
  }

  const { data: poem, error: poemFetchError } = await supabase
    .from("poems")
    .select("id, attribution_status")
    .eq("id", report.poem_id)
    .maybeSingle();
  if (poemFetchError || !poem) {
    return { error: "The reported poem no longer exists." };
  }
  if (poem.attribution_status === "disputed") {
    return { error: "This poem is already marked as disputed." };
  }

  const former = poem.attribution_status; // 'verified' | 'community'

  const { error: disputeError } = await supabase
    .from("poems")
    .update({ attribution_status: "disputed" })
    .eq("id", poem.id);
  if (disputeError) {
    return {
      error: `Could not mark the poem as disputed: ${disputeError.message}`,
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

export async function republishDisputedPoem(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "You must be logged in." };

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  if (!requireModeratorRole(profile?.role)) {
    return { error: "You are not authorized to moderate." };
  }

  const rateLimitErr = await enforceRateLimit(
    supabase,
    "moderationAction",
    user.id,
  );
  if (rateLimitErr) return { error: rateLimitErr };

  const reportId = formData.get("report_id");
  if (typeof reportId !== "string" || !reportId) {
    return { error: "Missing report id." };
  }

  const { data: report, error: fetchError } = await supabase
    .from("reports")
    .select("id, poem_id, status, former_attribution_status")
    .eq("id", reportId)
    .single();
  if (fetchError || !report) {
    return { error: "Could not find that report." };
  }
  if (report.status !== "open") {
    return { error: "This report has already been resolved." };
  }

  const { data: poem, error: poemFetchError } = await supabase
    .from("poems")
    .select("id, attribution_status")
    .eq("id", report.poem_id)
    .maybeSingle();
  if (poemFetchError || !poem) {
    return { error: "The poem no longer exists." };
  }
  if (poem.attribution_status !== "disputed") {
    return { error: "This poem is not currently disputed." };
  }

  // A report filed after the poem was already disputed carries no former tag,
  // so take it from the report that led to the dispute.
  let restoreTo = report.former_attribution_status;
  if (!restoreTo) {
    const { data: stamped } = await supabase
      .from("reports")
      .select("former_attribution_status")
      .eq("poem_id", poem.id)
      .not("former_attribution_status", "is", null)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    restoreTo = stamped?.former_attribution_status ?? "community";
  }
  const { error: restoreError } = await supabase
    .from("poems")
    .update({ attribution_status: restoreTo })
    .eq("id", poem.id);
  if (restoreError) {
    return { error: `Could not republish the poem: ${restoreError.message}` };
  }

  const { error: resolveError } = await supabase
    .from("reports")
    .update({ status: "resolved", resolved_by: user.id })
    .eq("id", reportId);
  if (resolveError) {
    return {
      error:
        `Poem republished, but could not resolve the report: ${resolveError.message}`,
    };
  }

  publicContentChanged();
  return { success: true };
}

export async function removeDisputedPoem(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "You must be logged in." };

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  if (!requireModeratorRole(profile?.role)) {
    return { error: "You are not authorized to moderate." };
  }

  const rateLimitErr = await enforceRateLimit(
    supabase,
    "moderationAction",
    user.id,
  );
  if (rateLimitErr) return { error: rateLimitErr };

  const reportId = formData.get("report_id");
  if (typeof reportId !== "string" || !reportId) {
    return { error: "Missing report id." };
  }

  const { data: report, error: fetchError } = await supabase
    .from("reports")
    .select("id, poem_id, status")
    .eq("id", reportId)
    .single();
  if (fetchError || !report) {
    return { error: "Could not find that report." };
  }
  if (report.status !== "open") {
    return { error: "This report has already been resolved." };
  }

  const { data: poem, error: poemFetchError } = await supabase
    .from("poems")
    .select("id, attribution_status")
    .eq("id", report.poem_id)
    .maybeSingle();
  if (poemFetchError || !poem) {
    return { error: "The poem no longer exists." };
  }
  if (poem.attribution_status !== "disputed") {
    return {
      error: "Only a disputed poem can be removed. Mark it disputed first.",
    };
  }

  const removedPaths = await publicPathsOfPoem(supabase, poem.id);
  // Favorites and reports cascade-delete with the poem.
  const { error: deleteError } = await supabase
    .from("poems")
    .delete()
    .eq("id", poem.id);
  if (deleteError) {
    return { error: `Could not remove the poem: ${deleteError.message}` };
  }

  pingIndexNow(removedPaths);
  publicContentChanged();
  return { success: true };
}

export async function reportPoem(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You must be logged in." };

  const rateLimitErr = await enforceRateLimit(supabase, "reportPoem", user.id);
  if (rateLimitErr) return { error: rateLimitErr };

  const parsedReport = reportSchema.safeParse({
    poemId: String(formData.get("poem_id") ?? "").trim(),
    reason: String(formData.get("reason") ?? ""),
  });
  if (!parsedReport.success) {
    return {
      error: parsedReport.error.issues[0]?.message ?? "Please describe the problem with this poem.",
    };
  }
  const { poemId, reason } = parsedReport.data;

  const { data: poem } = await supabase
    .from("poems")
    .select("id")
    .eq("id", poemId)
    .maybeSingle();
  if (!poem) return { error: "This poem can no longer be found." };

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
      return { error: "You've already reported this poem." };
    }
    return {
      error: mapDbError(
        error,
        "Could not submit your report. Please try again.",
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
  if (!user) return { error: "You must be logged in." };

  const rateLimitErr = await enforceRateLimit(
    supabase,
    "cancelReport",
    user.id,
  );
  if (rateLimitErr) return { error: rateLimitErr };

  const poemId = String(formData.get("poem_id") ?? "").trim();
  if (!poemId) return { error: "Missing poem." };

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
    return { error: error.message || "Could not cancel your report." };
  }
  if (!deleted || deleted.length === 0) {
    return {
      error:
        "This report can no longer be cancelled — a moderator has already reviewed it.",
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
  if (!user) return { error: "You must be logged in." };

  const rateLimitErr = await enforceRateLimit(
    supabase,
    "profileUpdate",
    user.id,
  );
  if (rateLimitErr) return { error: rateLimitErr };

  const nameAm = String(formData.get("name_am") ?? "").trim();
  const nameEn = String(formData.get("name_en") ?? "").trim();
  const bio = String(formData.get("bio") ?? "").trim();

  if (!nameAm) return { error: "The poet's Amharic name is required." };

  const birthYearRaw = String(formData.get("birth_year") ?? "").trim();
  let birthYear: number | null = null;
  if (birthYearRaw) {
    const n = Number(birthYearRaw);
    if (!Number.isInteger(n) || n < 1000 || n > currentEcYear()) {
      return { error: "Birth year must be a valid year." };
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
      error: mapDbError(error, "Could not save your poet details."),
    };
  }
  if (!poetId) {
    return { error: "Could not save your poet details." };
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
  error?: string;
  success?: string;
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
  if (!user) return { error: "You must be logged in." };

  const rateLimitErr = await enforceRateLimit(
    supabase,
    "accountChange",
    user.id,
  );
  if (rateLimitErr) return { error: rateLimitErr };

  const email = String(formData.get("email") ?? "").trim();
  if (!email) return { error: "New email is required." };

  // Relies on Supabase's built-in secure email change: confirmation links
  // go to BOTH the current and the new address.
  const { error } = await supabase.auth.updateUser({ email });
  if (error) return { error: humanAuthError(error) };

  return {
    success:
      "Confirmation links were sent to both your current and your new email address. The change completes once confirmed.",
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
  if (!user) return { error: "You must be logged in." };

  const rateLimitErr = await enforceRateLimit(
    supabase,
    "accountChange",
    user.id,
  );
  if (rateLimitErr) return { error: rateLimitErr };

  const password = String(formData.get("password") ?? "");
  if (!password) return { error: "New password is required." };

  // "Require current password when updating" is enabled in Supabase Auth,
  // so updateUser fails without it.
  const currentPassword = String(formData.get("current_password") ?? "");

  const { error } = await supabase.auth.updateUser({
    password,
    ...(currentPassword ? { current_password: currentPassword } : {}),
  });
  if (error) return { error: humanAuthError(error) };

  return { success: "Your password has been changed." };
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
    return { error: parsed.error.issues[0]?.message ?? "Please enter a valid email address." };
  }

  const captchaToken = String(formData.get("captcha_token") ?? "").trim();
  const redirectTo = `${getSiteUrl()}/auth/callback?next=/reset-password`;

  // Always return neutral success so attackers cannot enumerate registered emails.
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data, {
    redirectTo,
    ...(captchaToken ? { captchaToken } : {}),
  });
  if (error) {
    logSecurityEvent("auth_password_reset_requested", {
      route: "forgot-password",
      code: (error as { code?: string }).code,
    });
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
    return { error: "This reset link has expired or is invalid. Please request a new one." };
  }

  const password = String(formData.get("password") ?? "");
  if (password.length < 8) {
    return { error: "Password must be at least 8 characters long." };
  }

  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: mapAuthError(error) };

  return { success: true };
}

export async function exportMyData(): Promise<{
  ok: boolean;
  data?: unknown;
  error?: string;
}> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "You must be logged in." };

  const rateLimitErr = await enforceRateLimit(
    supabase,
    "accountExport",
    user.id,
  );
  if (rateLimitErr) return { ok: false, error: rateLimitErr };

  const { data, error } = await supabase.rpc("export_my_data");
  if (error) {
    return { ok: false, error: mapDbError(error, "Could not export your data.") };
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
  if (!user) return { error: "You must be logged in." };

  const rateLimitErr = await enforceRateLimit(
    supabase,
    "accountDelete",
    user.id,
  );
  if (rateLimitErr) return { error: rateLimitErr };

  const confirmation = normalizePoemBody(String(formData.get("confirm") ?? ""));
  if (confirmation !== "DELETE") {
    return { error: "Please type DELETE to confirm account deletion." };
  }

  const { error } = await supabase.rpc("delete_my_account");
  if (error) {
    return {
      error: mapDbError(
        error,
        "Could not delete your account. Staff accounts must be demoted first.",
      ),
    };
  }

  logSecurityEvent("account_deleted", { actorId: user.id, route: "profile" });
  await supabase.auth.signOut();
  publicContentChanged();
  redirect("/");
}
