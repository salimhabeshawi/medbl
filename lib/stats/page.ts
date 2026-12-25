import "server-only";
import { requireSuperAdmin } from "@/lib/auth/roles";
import { getRangeContext } from "@/lib/stats/queries";
import { parseStatsRange, rpcRange, type RawParams } from "@/lib/stats/range";

export type StatsPageProps = { searchParams: Promise<RawParams> };

/** Access check plus the parsed range, for every page under /moderate/stats. */
export async function statsPage({ searchParams }: StatsPageProps) {
  await requireSuperAdmin();
  const [params, context] = await Promise.all([searchParams, getRangeContext()]);
  const range = parseStatsRange(params, context);
  const span = rpcRange(range);
  return {
    range,
    span,
    buckets: { ...span, p_granularity: range.granularity },
    asOf: new Date().toISOString(),
  };
}
