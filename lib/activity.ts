import "server-only";
import { after } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { logSecurityEvent } from "@/lib/logger";

/**
 * Marks the signed-in user as active today, after the response has been sent.
 * De-duplicated by the table's (user_id, day) primary key rather than a cookie:
 * a repeat call is one no-op insert, and Medbl promises no tracking cookies.
 */
export async function recordActivityAfterResponse(): Promise<void> {
  const supabase = await createClient();
  after(async () => {
    try {
      const { error } = await supabase.rpc("touch_user_activity");
      if (error) {
        logSecurityEvent("server_error", { route: "touch_user_activity", code: error.code });
      }
    } catch {
      logSecurityEvent("server_error", { route: "touch_user_activity" });
    }
  });
}
