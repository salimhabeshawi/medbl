import { NextRequest, NextResponse } from "next/server";
import { isbot } from "isbot";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isCrossSiteRequest } from "@/lib/same-origin";

const uuidSchema = z.string().uuid();

/**
 * Counts one completed share or copy. The daily caps are enforced inside
 * record_poem_share() (10 per user per poem, 200 per poem for all anonymous
 * visitors), so no cookie or IP address is involved. The reader never sees
 * the outcome.
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  if (isCrossSiteRequest(request)) {
    return NextResponse.json({ ok: false }, { status: 403 });
  }
  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  if (isbot(request.headers.get("user-agent") ?? "")) {
    return NextResponse.json({ ok: true, counted: false });
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("record_poem_share", { p_poem_id: id });
  return NextResponse.json({ ok: !error, counted: data === true });
}
