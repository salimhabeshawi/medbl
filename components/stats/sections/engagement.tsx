"use client";

import { hourLabel, weekdayName } from "@/lib/stats/format";
import { busiestCell } from "@/lib/stats/insights";
import type { Granularity } from "@/lib/stats/range";
import type { ActivityRow, HeatmapRow, StickinessRow } from "@/lib/stats/types";
import { ChartFrame } from "../charts/chart-frame";
import { Heatmap } from "../charts/heatmap";
import type { Series } from "../charts/legend";
import { LineChart } from "../charts/time-series-chart";
import { isEmpty, useStatsLabels } from "../use-stats-labels";

export function EngagementSection({
  activity,
  stickiness,
  heatmap,
  granularity,
}: {
  activity: ActivityRow[];
  /** Null when the range is longer than the daily 400-point cap. */
  stickiness: StickinessRow[] | null;
  heatmap: HeatmapRow[];
  granularity: Granularity;
}) {
  const { t, locale, format, percent, timeTable } = useStatsLabels();
  const reading: Series[] = [
    { key: "views", label: t("metric_views"), slot: 1 },
    { key: "shares", label: t("metric_shares"), slot: 2 },
    { key: "favorites", label: t("metric_favorites"), slot: 3 },
  ];
  const active: Series[] = [{ key: "active_users", label: t("metric_active_users"), slot: 1 }];
  const windows: Series[] = [
    { key: "dau", label: t("dau"), slot: 1 },
    { key: "wau", label: t("wau"), slot: 2 },
    { key: "mau", label: t("mau"), slot: 3 },
  ];
  const latest = stickiness?.at(-1);
  const busiest = busiestCell(heatmap);
  const max = busiest?.views ?? 0;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <ChartFrame
        className="lg:col-span-2"
        title={t("readingTitle")}
        subtitle={t("readingSubtitle")}
        info={t("sharesInfo")}
        table={timeTable("reading", activity, reading, granularity)}
        empty={isEmpty(activity, ["views", "shares", "favorites"])}
      >
        <LineChart data={activity} series={reading} granularity={granularity} label={t("readingTitle")} />
      </ChartFrame>
      <ChartFrame
        title={t("activeTitle")}
        subtitle={t("activeSubtitle")}
        table={timeTable("active-users", activity, active, granularity)}
        empty={isEmpty(activity, ["active_users"])}
      >
        <LineChart data={activity} series={active} granularity={granularity} label={t("activeTitle")} />
      </ChartFrame>
      <ChartFrame
        title={t("stickinessTitle")}
        subtitle={latest ? t("stickinessNow", { pct: percent(latest.ratio) }) : undefined}
        info={t("stickinessInfo")}
        table={timeTable(
          "stickiness",
          stickiness ?? [],
          [...windows, { key: "ratio", label: t("stickinessRatio") }],
          "day",
        )}
        empty={!stickiness || isEmpty(stickiness, ["mau"])}
        emptyMessage={stickiness ? undefined : t("stickinessTooLong")}
      >
        <LineChart data={stickiness ?? []} series={windows} granularity="day" label={t("stickinessTitle")} />
      </ChartFrame>
      <ChartFrame
        className="lg:col-span-2"
        title={t("heatmapTitle")}
        subtitle={
          busiest
            ? t("heatmapBusiest", {
                weekday: weekdayName(busiest.weekday, locale, "long"),
                hour: hourLabel(busiest.hour),
                count: busiest.views,
              })
            : undefined
        }
        info={t("heatmapInfo")}
        table={{
          name: "weekday-hour",
          columns: [
            { key: "weekday", label: t("weekday") },
            { key: "hour", label: t("hour") },
            { key: "views", label: t("metric_views") },
          ],
          rows: heatmap.map((cell) => ({
            weekday: weekdayName(cell.weekday, locale, "long"),
            hour: hourLabel(cell.hour),
            views: cell.views,
          })),
        }}
        empty={max === 0}
      >
        <Heatmap
          label={t("heatmapTitle")}
          columns={Array.from({ length: 24 }, (_, hour) => (hour % 3 === 0 ? String(hour) : ""))}
          rows={Array.from({ length: 7 }, (_, i) => ({
            key: String(i + 1),
            label: weekdayName(i + 1, locale, "short"),
            cells: heatmap
              .filter((cell) => cell.weekday === i + 1)
              .map((cell) => ({
                share: cell.views / max,
                title: `${weekdayName(cell.weekday, locale, "long")} ${hourLabel(cell.hour)}: ${format.number(cell.views)}`,
                highlight: cell === busiest,
              })),
          }))}
        />
      </ChartFrame>
    </div>
  );
}
