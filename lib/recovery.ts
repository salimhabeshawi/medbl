import type { NextRequest, NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";

/** Holds the user id for a few minutes after a password-reset link was opened. */
export const RECOVERY_COOKIE = "medbl-recovery";
const RECOVERY_SECONDS = 15 * 60;

/** Only a link that was just opened may set a password without the current one. */
export function startRecovery(response: NextResponse, userId: string): NextResponse {
  response.cookies.set(RECOVERY_COOKIE, userId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: RECOVERY_SECONDS,
  });
  return response;
}

export async function isRecovering(request: NextRequest, supabase: SupabaseClient): Promise<boolean> {
  const id = request.cookies.get(RECOVERY_COOKIE)?.value;
  if (!id) return false;
  const { data } = await supabase.auth.getUser();
  return data.user?.id === id;
}
