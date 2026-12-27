import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { PUBLIC_TAG } from "@/lib/public/client";

/**
 * Drops the stored public pages after a test has written to the database
 * directly. Built only in development and E2E builds (see next.config.ts).
 */
export function POST() {
  revalidateTag(PUBLIC_TAG, { expire: 0 });
  return NextResponse.json({ ok: true });
}
