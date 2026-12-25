import type { NextRequest } from "next/server";

/** True for cross-site POSTs, which could otherwise inflate public counters. */
export function isCrossSiteRequest(request: NextRequest): boolean {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "same-site") return true;
  const origin = request.headers.get("origin");
  return Boolean(origin && origin !== request.nextUrl.origin);
}
