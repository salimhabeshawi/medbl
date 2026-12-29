import "server-only";
import type { createClient } from "@/lib/supabase/server";
import { normalizeLineText, normalizePoemBody } from "@/lib/validation";

/**
 * Whether a waiting submission is still what the moderator's card was opened with. The
 * submitter can edit meanwhile, and nobody should decide about a text they have not seen.
 */
export async function submissionState(
  supabase: Awaited<ReturnType<typeof createClient>>,
  submissionId: string,
  seen: { title: string; body: string },
): Promise<"unchanged" | "changed" | "gone"> {
  const { data } = await supabase
    .from("poem_submissions")
    .select("title, body")
    .eq("id", submissionId)
    .eq("status", "pending")
    .maybeSingle();
  if (!data) return "gone";
  return normalizeLineText(data.title) === normalizeLineText(seen.title) &&
    normalizePoemBody(data.body) === normalizePoemBody(seen.body)
    ? "unchanged"
    : "changed";
}
