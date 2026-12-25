"use client";

import { ArrowDown, ArrowUp, Minus } from "lucide-react";
import { cn } from "cn";
import { Card, CardContent } from "@/components/ui/card";
import { bucketLabel, hourLabel, weekdayName } from "@/lib/stats/format";
import type { Insight } from "@/lib/stats/insights";
import type { Granularity } from "@/lib/stats/range";
import type {
  ActivityRow,
  GrowthRow,
  KpiRow,
  ReportsRow,
  SignupsRow,
  SubmissionsRow,
} from "@/lib/stats/types";
import { ChartFrame } from "../charts/chart-frame";
import { Sparkline } from "../charts/sparkline";
import { LineChart } from "../charts/time-series-chart";
import type { Slot } from "../charts/palette";
import { isEmpty, useStatsLabels } from "../use-stats-labels";

/** Metrics where a rise is bad news, so the color is inverted. */
const UP_IS_BAD = new Set(["open_reports"]);

const KPI_ORDER = [
  "total_users",
  "active_users",
  "total_poems",
  "total_poets",
  "views",
  "shares",
  "favorites",
  "submissions",
  "approval_rate",
  "open_reports",
];

function DeltaChip({ metric, delta }: { metric: string; delta: number | null }) {
  const { t, percent } = useStatsLabels();
  if (delta === null) return <span className="text-xs text-muted-foreground">{t("noPrevious")}</span>;
  const Icon = delta === 0 ? Minus : delta > 0 ? ArrowUp : ArrowDown;
  const good = delta === 0 ? null : delta > 0 !== UP_IS_BAD.has(metric);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 text-xs font-medium",
        good === null ? "text-muted-foreground" : good ? "text-secondary" : "text-destructive",
      )}
    >
      <Icon className="size-3" aria-hidden="true" />
      <span className="sr-only">{t(delta > 0 ? "up" : delta < 0 ? "down" : "unchanged")} </span>
      {percent(Math.abs(delta))}
    </span>
  );
}

export function KpiSection({
  kpis,
  insights,
  compare,
  sparks,
}: {
  kpis: KpiRow[];
  insights: Insight[];
  compare: boolean;
  sparks: Record<string, number[]>;
}) {
  const { t, format, locale, name, percent } = useStatsLabels();
  const byMetric = new Map(kpis.map((kpi) => [kpi.metric, kpi]));

  function sentence(insight: Insight): string {
    switch (insight.key) {
      case "moverUp":
      case "moverDown":
        return t(`insight_${insight.key}`, { metric: t(`metric_${insight.metric}`), pct: percent(insight.pct) });
      case "bestBucket":
        return t(`insight_best_${insight.granularity}`, {
          bucket: bucketLabel(insight.bucket, insight.granularity, locale),
          count: insight.count,
        });
      case "categoryGrowth":
        return t("insight_categoryGrowth", {
          category: name(insight.nameAm, insight.nameEn) ?? "",
          pct: percent(insight.pct),
        });
      case "busiestHour":
        return t("insight_busiestHour", {
          weekday: weekdayName(insight.weekday, locale, "long"),
          hour: hourLabel(insight.hour),
        });
      case "queueClear":
        return t("insight_queueClear");
      default:
        return t(`insight_${insight.key}`, { count: insight.count });
    }
  }

  return (
    <>
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {KPI_ORDER.map((metric) => {
          const kpi = byMetric.get(metric);
          const value = kpi?.current_value ?? null;
          return (
            <Card key={metric} data-kpi={metric} className="border-border shadow-none">
              <CardContent className="flex h-full flex-col p-4">
                <dt className="text-sm text-muted-foreground">{t(`metric_${metric}`)}</dt>
                <dd className="mt-1 text-2xl font-semibold tabular-nums sm:text-3xl">
                  {metric === "approval_rate"
                    ? percent(value)
                    : format.number(value ?? 0, { notation: (value ?? 0) >= 10_000 ? "compact" : "standard" })}
                </dd>
                {compare ? (
                  <dd className="mt-1"><DeltaChip metric={metric} delta={kpi?.delta_pct ?? null} /></dd>
                ) : null}
                <dd className="mt-auto pt-3"><Sparkline values={sparks[metric] ?? []} /></dd>
              </CardContent>
            </Card>
          );
        })}
      </dl>
      {compare ? <p className="mt-2 text-xs text-muted-foreground">{t("deltaNote")}</p> : null}

      <Card className="mt-4 border-border shadow-none">
        <CardContent className="p-4 sm:p-5">
          <h3 className="mb-3 text-lg font-semibold">{t("whatChanged")}</h3>
          <ul className="list-disc space-y-2 pl-5 text-sm leading-6 marker:text-primary">
            {insights.map((insight, i) => <li key={i}>{sentence(insight)}</li>)}
          </ul>
        </CardContent>
      </Card>
    </>
  );
}

export type OverviewSeries = {
  activity: ActivityRow[];
  signups: SignupsRow[];
  submissions: SubmissionsRow[];
  growth: GrowthRow[];
  reports: ReportsRow[];
};

/** Three small charts, because the three measures have very different scales. */
export function TrendsSection({
  series,
  granularity,
}: {
  series: Pick<OverviewSeries, "activity" | "signups" | "submissions">;
  granularity: Granularity;
}) {
  const { t, timeTable } = useStatsLabels();
  const data = series.activity.map((row, i) => ({
    bucket: row.bucket,
    views: row.views,
    signups: series.signups[i]?.total ?? 0,
    submissions: series.submissions[i]?.received ?? 0,
  }));
  const panels: { key: string; label: string; slot: Slot }[] = [
    { key: "views", label: t("metric_views"), slot: 1 },
    { key: "signups", label: t("metric_new_users"), slot: 2 },
    { key: "submissions", label: t("metric_submissions"), slot: 3 },
  ];
  return (
    <ChartFrame
      title={t("trendsTitle")}
      subtitle={t("trendsSubtitle")}
      table={timeTable("trends", data, panels, granularity)}
      empty={isEmpty(data, panels.map((panel) => panel.key))}
    >
      <div className="grid gap-6 lg:grid-cols-3">
        {panels.map((panel) => (
          <div key={panel.key} className="min-w-0">
            <h4 className="mb-1 font-sans text-sm font-medium">{panel.label}</h4>
            <LineChart data={data} series={[panel]} granularity={granularity} label={panel.label} height={170} />
          </div>
        ))}
      </div>
    </ChartFrame>
  );
}
