import "server-only";
import { after } from "next/server";
import { logSecurityEvent } from "@/lib/logger";
import { absoluteUrl, siteOrigin } from "@/lib/seo/urls";

/**
 * Tells IndexNow (Bing, Yandex, and others) that public pages changed. Runs
 * after the response, and a failure never reaches the user. Only pass addresses
 * of published content: never a pending or rejected submission.
 */
export function pingIndexNow(paths: string[]) {
  const key = process.env.NEXT_PUBLIC_INDEXNOW_KEY;
  const endpoint = process.env.INDEXNOW_ENDPOINT || "https://api.indexnow.org/indexnow";
  const { host, hostname } = new URL(siteOrigin());
  if (!key || paths.length === 0) return;
  // Local and preview builds must not announce addresses nobody can open.
  if (hostname === "localhost" && !process.env.INDEXNOW_ENDPOINT) return;
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production") return;

  after(async () => {
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: JSON.stringify({
          host,
          key,
          keyLocation: absoluteUrl(`/${key}.txt`),
          urlList: [...new Set(paths)].map((path) => absoluteUrl(path)),
        }),
        signal: AbortSignal.timeout(5000),
      });
      if (!response.ok) {
        logSecurityEvent("server_error", { route: "indexnow", code: String(response.status) });
      }
    } catch {
      logSecurityEvent("server_error", { route: "indexnow" });
    }
  });
}
