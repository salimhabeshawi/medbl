import { NextResponse } from "next/server";
import { recordActivityAfterResponse } from "@/lib/activity";
import {
  getCurrentUserWithRole,
  getModerationPendingCounts,
  hasPendingModeration,
  isModerator,
} from "@/lib/moderation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "private, no-store" };
const PAGE = 1000;
const MAX_PAGES = 5;

async function favoriteIds(userId: string): Promise<string[]> {
  const supabase = await createClient();
  const ids: string[] = [];
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const { data } = await supabase
      .from("favorites")
      .select("poem_id")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .range(page * PAGE, (page + 1) * PAGE - 1);
    ids.push(...(data ?? []).map((row) => row.poem_id));
    if ((data?.length ?? 0) < PAGE) break;
  }
  return ids;
}

/** The reader's own header and hearts, for pages that are shared by everyone. */
export async function GET() {
  const user = await getCurrentUserWithRole();
  if (!user) {
    return NextResponse.json({ user: null, favorites: [] }, { headers: NO_STORE });
  }
  const [favorites, counts] = await Promise.all([
    favoriteIds(user.id),
    isModerator(user.role) ? getModerationPendingCounts() : null,
    recordActivityAfterResponse(),
  ]);
  return NextResponse.json(
    {
      user: { email: user.email, role: user.role, moderationDot: hasPendingModeration(counts) },
      favorites,
    },
    { headers: NO_STORE },
  );
}
