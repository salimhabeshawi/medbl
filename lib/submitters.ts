import "server-only";
import type { Submitter } from "@/lib/removal";
import type { createClient } from "@/lib/supabase/server";

/** The members among these ids, with how many poems they published. Staff are left out. */
export async function getSubmitters(
  supabase: Awaited<ReturnType<typeof createClient>>,
  ids: (string | null | undefined)[],
): Promise<Map<string, Submitter>> {
  const wanted = [...new Set(ids.filter((id): id is string => Boolean(id)))];
  if (wanted.length === 0) return new Map();
  const { data } = await supabase
    .from("profiles")
    .select("id, banned_at")
    .in("id", wanted)
    .eq("role", "member");
  const members = await Promise.all(
    (data ?? []).map(async ({ id, banned_at }): Promise<Submitter> => {
      const { count } = await supabase
        .from("poems")
        .select("id", { count: "exact", head: true })
        .eq("submitted_by", id);
      return { id, banned: banned_at !== null, poems: count ?? 0 };
    }),
  );
  return new Map(members.map((member) => [member.id, member]));
}
