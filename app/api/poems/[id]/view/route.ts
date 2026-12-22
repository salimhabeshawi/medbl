import { NextRequest, NextResponse } from "next/server";
import { isbot } from "isbot";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const uuidSchema = z.string().uuid();
const DEDUPE_SECONDS = 6 * 60 * 60; // 6 hours

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  // Reject cross-site POSTs to prevent forged view inflation.
  const secFetchSite = request.headers.get("sec-fetch-site");
  if (secFetchSite && secFetchSite !== "same-origin" && secFetchSite !== "same-site") {
    return NextResponse.json({ ok: false }, { status: 403 });
  }
  const origin = request.headers.get("origin");
  if (origin && origin !== request.nextUrl.origin) {
    return NextResponse.json({ ok: false }, { status: 403 });
  }

  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const ua = request.headers.get("user-agent") ?? "";
  if (isbot(ua)) {
    return NextResponse.json({ ok: true, counted: false });
  }

  const cookieName = `mv_${id.replace(/-/g, "")}`;
  if (request.cookies.get(cookieName)?.value === "1") {
    return NextResponse.json({ ok: true, counted: false });
  }

  const supabase = await createClient();
  const ip = await getClientIp();
  const limit = await checkRateLimit(supabase, "viewIncrement", ip);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  await supabase.rpc("increment_poem_view", { p_poem_id: id });

  const response = NextResponse.json({ ok: true, counted: true });
  response.cookies.set(cookieName, "1", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: DEDUPE_SECONDS,
  });
  return response;
}
