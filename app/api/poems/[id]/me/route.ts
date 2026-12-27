import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/seo/urls";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "private, no-store" };

/** What the signed-in reader has done with one poem. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!isUuid(id)) return NextResponse.json({}, { status: 400, headers: NO_STORE });
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({}, { status: 401, headers: NO_STORE });

  const [favorite, counts, reported] = await Promise.all([
    supabase.from("favorites").select("id").eq("user_id", user.id).eq("poem_id", id).maybeSingle(),
    supabase.rpc("get_poem_favorite_counts", { p_poem_ids: [id] }),
    supabase.rpc("has_open_report", { p_poem_id: id }),
  ]);
  return NextResponse.json(
    {
      favorited: Boolean(favorite.data),
      favoriteCount: Number(counts.data?.[0]?.favorite_count ?? 0),
      reported: Boolean(reported.data),
    },
    { headers: NO_STORE },
  );
}
