import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { todayInAddis, type RangeContext } from "@/lib/stats/range";
import type { StatsMeta } from "@/lib/stats/types";

/**
 * Calls one stats RPC as the signed-in user. The database refuses everyone but
 * the super admin. Never cache these results: they are private to one account.
 */
export async function statsRpc<T>(name: string, args: Record<string, unknown> = {}): Promise<T> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc(name, args);
  // The code only: stats payloads and messages are never logged.
  if (error) throw new Error(`Stats query failed: ${name} (${error.code})`);
  return data as T;
}

export const getStatsMeta = cache(async (): Promise<StatsMeta> => {
  const rows = await statsRpc<StatsMeta[]>("stats_meta");
  return rows[0] ?? { tracking_since: null, first_data_on: null };
});

/** A failed lookup only shortens "All time"; the sections report real errors. */
export async function getRangeContext(): Promise<RangeContext> {
  const today = todayInAddis();
  try {
    return { today, firstDay: (await getStatsMeta()).first_data_on ?? today };
  } catch {
    return { today, firstDay: today };
  }
}
