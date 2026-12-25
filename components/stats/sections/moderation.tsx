"use client";

import { Card, CardContent } from "@/components/ui/card";
import type { Granularity } from "@/lib/stats/range";
import type { ModerationStats, ReportsRow, SubmissionsRow } from "@/lib/stats/types";
import { ChartFrame } from "../charts/chart-frame";
import { HorizontalBarList } from "../charts/horizontal-bar-list";
import type { Series } from "../charts/legend";
import { LineChart } from "../charts/time-series-chart";
import { isEmpty, useStatsLabels } from "../use-stats-labels";

const AGES = ["under_1d", "d1_3", "d3_7", "over_7d"] as const;

export function ModerationSection({
  stats,
  submissions,
  reports,
  granularity,
}: {
  stats: ModerationStats;
  submissions: SubmissionsRow[];
  reports: ReportsRow[];
  granularity: Granularity;
}) {
  const { t, format, name, percent, hours, timeTable } = useStatsLabels();
  const flow: Series[] = [
    { key: "received", label: t("received"), slot: 1 },
    { key: "approved", label: t("approved"), slot: 2 },
    { key: "rejected", label: t("rejected"), slot: 4 },
  ];
  const queue: Series[] = [{ key: "pending_at_end", label: t("pendingAtEnd"), slot: 1 }];
  const reportFlow: Series[] = [
    { key: "opened", label: t("opened"), slot: 4 },
    { key: "resolved", label: t("resolved"), slot: 2 },
  ];
  const figures = [
    { key: "medianReview", value: hours(stats.review_median_hours) },
    { key: "p90Review", value: hours(stats.review_p90_hours) },
    { key: "metric_approval_rate", value: percent(stats.approval_rate) },
    { key: "medianReport", value: hours(stats.report_median_hours) },
  ];
  const people = stats.moderators.map((row) => ({
    ...row,
    label: name(row.poet_name_am, row.poet_name_en) ?? t("moderatorNumber", { n: row.number }),
  }));

  return (
    <>
      <dl className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {figures.map((figure) => (
          <Card key={figure.key} className="border-border shadow-none">
            <CardContent className="p-4">
              <dt className="text-sm text-muted-foreground">{t(figure.key)}</dt>
              <dd className="mt-1 text-2xl font-semibold">{figure.value}</dd>
            </CardContent>
          </Card>
        ))}
      </dl>
      <div className="grid gap-4 lg:grid-cols-2">
        <ChartFrame
          title={t("queueTitle")}
          subtitle={t("queueSubtitle", { count: stats.pending })}
          table={{
            name: "queue-age",
            columns: [{ key: "age", label: t("waiting") }, { key: "count", label: t("metric_submissions") }],
            rows: AGES.map((age) => ({ age: t(`age_${age}`), count: stats.ages[age] })),
          }}
          empty={stats.pending === 0}
          emptyMessage={t("insight_queueClear")}
        >
          <HorizontalBarList
            label={t("queueTitle")}
            items={AGES.map((age) => ({
              key: age,
              label: t(`age_${age}`),
              value: stats.ages[age],
              display: format.number(stats.ages[age]),
            }))}
          />
        </ChartFrame>
        <ChartFrame
          title={t("peopleTitle")}
          subtitle={t("peopleSubtitle")}
          info={t("peopleInfo")}
          table={{
            name: "moderators",
            columns: [
              { key: "label", label: t("moderator") },
              { key: "reviewed", label: t("reviewed") },
              { key: "resolved", label: t("resolvedReports") },
            ],
            rows: people.map(({ label, reviewed, resolved }) => ({ label, reviewed, resolved })),
          }}
          empty={people.every((row) => row.reviewed + row.resolved === 0)}
        >
          <HorizontalBarList
            label={t("peopleTitle")}
            slot={2}
            items={people.map((row) => ({
              key: String(row.number),
              label: row.label,
              sublabel: t("peopleDetail", { reviewed: row.reviewed, resolved: row.resolved }),
              value: row.reviewed + row.resolved,
              display: format.number(row.reviewed + row.resolved),
            }))}
          />
        </ChartFrame>
        <ChartFrame
          className="lg:col-span-2"
          title={t("flowTitle")}
          info={t("flowInfo")}
          table={timeTable("submissions", submissions, [...flow, ...queue], granularity)}
          empty={isEmpty(submissions, ["received", "approved", "rejected"])}
        >
          <LineChart data={submissions} series={flow} granularity={granularity} label={t("flowTitle")} />
        </ChartFrame>
        <ChartFrame
          title={t("queueSizeTitle")}
          table={timeTable("queue-size", submissions, queue, granularity)}
          empty={isEmpty(submissions, ["pending_at_end"])}
        >
          <LineChart data={submissions} series={queue} granularity={granularity} label={t("queueSizeTitle")} />
        </ChartFrame>
        <ChartFrame
          title={t("reportsTitle")}
          info={t("reportsInfo")}
          table={timeTable("reports", reports, reportFlow, granularity)}
          empty={isEmpty(reports, ["opened", "resolved"])}
        >
          <LineChart data={reports} series={reportFlow} granularity={granularity} label={t("reportsTitle")} />
        </ChartFrame>
      </div>
    </>
  );
}
