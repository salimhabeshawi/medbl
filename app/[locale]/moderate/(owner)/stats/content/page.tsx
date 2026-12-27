import { ContentTrendsSection, LeaderboardSection } from "@/components/stats/sections/content";
import { ChartGridSkeleton } from "@/components/stats/skeletons";
import { StatsBlock } from "@/components/stats/stats-block";
import { StatsAsOf } from "@/components/stats/stats-status";
import { statsPage, type StatsPageProps } from "@/lib/stats/page";
import { statsRpc } from "@/lib/stats/queries";
import {
  POEM_METRICS,
  POET_METRICS,
  type CategoryRow,
  type GrowthRow,
  type KpiRow,
  type PoemMetric,
  type PoetMetric,
  type SubmissionsRow,
  type TopPoemRow,
  type TopPoetRow,
} from "@/lib/stats/types";

export const dynamic = "force-dynamic";

/** One RPC per metric, so the switchers need no further request. */
async function byMetric<M extends string, Row>(
  rpc: string,
  metrics: readonly M[],
  span: Record<string, string>,
): Promise<Record<M, Row[]>> {
  const entries = await Promise.all(
    metrics.map(async (metric) => [
      metric,
      await statsRpc<Row[]>(rpc, { ...span, p_metric: metric, p_limit: 10 }),
    ]),
  );
  return Object.fromEntries(entries);
}

export default async function StatsContentPage(props: StatsPageProps) {
  const { range, span, buckets, asOf } = await statsPage(props);
  return (
    <>
      <StatsBlock
        fallback={<ChartGridSkeleton count={2} />}
        load={() =>
          Promise.all([
            byMetric<PoemMetric, TopPoemRow>("stats_top_poems", POEM_METRICS, span),
            byMetric<PoetMetric, TopPoetRow>("stats_top_poets", POET_METRICS, span),
          ])
        }
        render={([poems, poets]) => <LeaderboardSection poems={poems} poets={poets} />}
      />
      <StatsBlock
        fallback={<div className="mt-4"><ChartGridSkeleton wide={1} count={3} /></div>}
        load={() =>
          Promise.all([
            statsRpc<CategoryRow[]>("stats_category_mix", span),
            statsRpc<SubmissionsRow[]>("stats_submissions_series", buckets),
            statsRpc<GrowthRow[]>("stats_growth_cumulative", buckets),
            statsRpc<KpiRow[]>("stats_kpis", span),
          ])
        }
        render={([categories, submissions, growth, kpis]) => {
          const value = (metric: string) =>
            kpis.find((kpi) => kpi.metric === metric)?.current_value ?? 0;
          return (
            <ContentTrendsSection
              categories={categories}
              submissions={submissions}
              growth={growth}
              newPoemsBefore={value("total_poems") - value("new_poems")}
              granularity={range.granularity}
            />
          );
        }}
      />
      <StatsAsOf iso={asOf} />
    </>
  );
}
