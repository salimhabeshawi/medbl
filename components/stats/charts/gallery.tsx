"use client";

import { addDays } from "@/lib/stats/range";
import { useStatsLabels } from "../use-stats-labels";
import { ChartFrame, type ChartTable } from "./chart-frame";
import { Donut } from "./donut";
import { Funnel } from "./funnel";
import { Gauge } from "./gauge";
import { Heatmap } from "./heatmap";
import { HorizontalBarList } from "./horizontal-bar-list";
import type { Series } from "./legend";
import { Sparkline } from "./sparkline";
import { AreaChart, LineChart, StackedBarChart } from "./time-series-chart";

const SERIES: Series[] = [
  { key: "a", label: "First", slot: 1 },
  { key: "b", label: "Second", slot: 2 },
  { key: "c", label: "Third", slot: 3 },
];

const COUNTS = { empty: 0, one: 1, many: 90 };

/** Development page: the whole kit with no data, one point, and many points. */
export function ChartGallery() {
  const { timeTable } = useStatsLabels();
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="mb-6 font-serif text-2xl font-semibold">Chart gallery</h1>
      {Object.entries(COUNTS).map(([size, count]) => {
        const data = Array.from({ length: count }, (_, i) => ({
          bucket: addDays("2026-01-01", i),
          a: 20 + ((i * 7) % 13),
          b: 10 + ((i * 5) % 11),
          c: (i * 3) % 9,
        }));
        const items = data.slice(0, 8).map((row, i) => ({
          key: row.bucket,
          label: `Item ${i + 1}`,
          value: row.a,
        }));
        const time = (name: string) => timeTable(`${name}-${size}`, data, SERIES, "day");
        const list = (name: string): ChartTable => ({
          name: `${name}-${size}`,
          columns: [{ key: "label", label: "Item" }, { key: "value", label: "Value" }],
          rows: items.map(({ label, value }) => ({ label, value })),
        });
        const chart = { data, series: SERIES, granularity: "day" as const };
        return (
          <section key={size} className="mb-10">
            <h2 className="mb-3 text-xl font-semibold">{size}</h2>
            <div className="grid gap-4 lg:grid-cols-2">
              <ChartFrame title="Line" table={time("line")} empty={!count}><LineChart {...chart} label="Line" /></ChartFrame>
              <ChartFrame title="Area" table={time("area")} empty={!count}><AreaChart {...chart} label="Area" /></ChartFrame>
              <ChartFrame title="Stacked" table={time("stacked")} empty={!count}><StackedBarChart {...chart} label="Stacked" /></ChartFrame>
              <ChartFrame title="Bars" table={list("bars")} empty={!count}>
                <HorizontalBarList label="Bars" items={items.map((item) => ({ ...item, display: String(item.value) }))} />
              </ChartFrame>
              <ChartFrame title="Donut" table={list("donut")} empty={!count}>
                <Donut slices={items} otherLabel="Other" totalLabel="Total" label="Donut" />
              </ChartFrame>
              <ChartFrame title="Funnel" table={list("funnel")} empty={!count}>
                <Funnel label="Funnel" steps={items.map((item) => ({ key: item.key, label: item.label, users: item.value, pct: item.value }))} />
              </ChartFrame>
              <ChartFrame title="Heatmap" table={list("heatmap")} empty={!count}>
                <Heatmap label="Heatmap" columns={items.map((_, i) => String(i))} rows={[{ key: "row", label: "Row", cells: items.map((item) => ({ share: item.value / 33, title: item.label, text: String(item.value) })) }]} />
              </ChartFrame>
              <ChartFrame title="Gauge and sparkline" table={list("gauge")} empty={!count}>
                <Gauge label="Usage" value={count} limit={100} display={`${count} of 100`} stateLabel="State" />
                <Sparkline values={data.map((row) => row.a)} />
              </ChartFrame>
            </div>
          </section>
        );
      })}
    </div>
  );
}
