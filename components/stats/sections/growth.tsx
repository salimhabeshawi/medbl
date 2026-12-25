"use client";

import { bucketLabel } from "@/lib/stats/format";
import type { Granularity } from "@/lib/stats/range";
import type { CohortRow, FunnelRow, GrowthRow, SignupsRow } from "@/lib/stats/types";
import { ChartFrame } from "../charts/chart-frame";
import { Funnel } from "../charts/funnel";
import { Heatmap } from "../charts/heatmap";
import type { Series } from "../charts/legend";
import { AreaChart, StackedBarChart } from "../charts/time-series-chart";
import { isEmpty, useStatsLabels } from "../use-stats-labels";

export function GrowthSection({
  signups,
  growth,
  funnel,
  cohorts,
  granularity,
}: {
  signups: SignupsRow[];
  growth: GrowthRow[];
  funnel: FunnelRow[];
  cohorts: CohortRow[];
  granularity: Granularity;
}) {
  const { t, locale, format, percent, timeTable } = useStatsLabels();
  const signupSeries: Series[] = [
    { key: "email", label: t("provider_email"), slot: 1 },
    { key: "google", label: t("provider_google"), slot: 2 },
    ...(signups.some((row) => row.other > 0)
      ? [{ key: "other", label: t("other"), slot: 3 } as const]
      : []),
  ];
  const growthSeries: Series[] = [
    { key: "users", label: t("metric_total_users"), slot: 1 },
    { key: "poems", label: t("metric_total_poems"), slot: 2 },
    { key: "poets", label: t("metric_total_poets"), slot: 3 },
  ];

  const weeks = [...new Set(cohorts.map((row) => row.cohort_week))];
  const offsets = Math.max(-1, ...cohorts.map((row) => row.week_offset)) + 1;
  const cell = new Map(cohorts.map((row) => [`${row.cohort_week}:${row.week_offset}`, row]));

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <ChartFrame
        className="lg:col-span-2"
        title={t("signupsTitle")}
        subtitle={t("signupsSubtitle")}
        table={timeTable("signups", signups, signupSeries, granularity)}
        empty={isEmpty(signups, ["total"])}
      >
        <StackedBarChart data={signups} series={signupSeries} granularity={granularity} label={t("signupsTitle")} />
      </ChartFrame>
      <ChartFrame
        title={t("growthTitle")}
        subtitle={t("growthSubtitle")}
        table={timeTable("growth", growth, growthSeries, granularity)}
        empty={isEmpty(growth, ["users", "poems", "poets"])}
      >
        <AreaChart data={growth} series={growthSeries} granularity={granularity} label={t("growthTitle")} />
      </ChartFrame>
      <ChartFrame
        title={t("funnelTitle")}
        subtitle={t("funnelSubtitle")}
        info={t("funnelInfo")}
        table={{
          name: "funnel",
          columns: [
            { key: "stage", label: t("step") },
            { key: "users", label: t("users") },
            { key: "pct", label: t("pctOfSignups") },
          ],
          rows: funnel.map((row) => ({ stage: t(`stage_${row.stage}`), users: row.users, pct: row.pct_of_signups })),
        }}
        empty={!funnel[0]?.users}
      >
        <Funnel
          label={t("funnelTitle")}
          steps={funnel.map((row) => ({
            key: row.stage,
            label: t(`stage_${row.stage}`),
            users: row.users,
            pct: row.pct_of_signups,
          }))}
        />
      </ChartFrame>
      <ChartFrame
        className="lg:col-span-2"
        title={t("cohortsTitle")}
        subtitle={t("cohortsSubtitle")}
        info={t("cohortsInfo")}
        table={{
          name: "retention",
          columns: [
            { key: "cohort", label: t("cohortWeek") },
            { key: "size", label: t("users") },
            { key: "offset", label: t("weekOffset") },
            { key: "active", label: t("metric_active_users") },
          ],
          rows: cohorts.map((row) => ({
            cohort: bucketLabel(row.cohort_week, "day", locale),
            size: row.cohort_size,
            offset: row.week_offset,
            active: row.active_users,
          })),
        }}
        empty={cohorts.length === 0}
      >
        <Heatmap
          label={t("cohortsTitle")}
          minCell={44}
          columns={Array.from({ length: offsets }, (_, k) => t("weekShort", { n: k }))}
          rows={weeks.map((week) => {
            const size = cohorts.find((row) => row.cohort_week === week)!.cohort_size;
            const label = `${bucketLabel(week, "day", locale)} (${format.number(size)})`;
            return {
              key: week,
              label,
              cells: Array.from({ length: offsets }, (_, k) => {
                const row = cell.get(`${week}:${k}`);
                if (!row) return null;
                const pct = Math.round((100 * row.active_users) / row.cohort_size);
                return {
                  share: pct / 100,
                  text: percent(pct),
                  title: `${label}, ${t("weekShort", { n: k })}: ${percent(pct)}`,
                };
              }),
            };
          })}
        />
      </ChartFrame>
    </div>
  );
}
