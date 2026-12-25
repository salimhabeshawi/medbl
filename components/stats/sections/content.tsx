"use client";

import { useState } from "react";
import type { Granularity } from "@/lib/stats/range";
import {
  POEM_METRICS,
  POET_METRICS,
  type CategoryRow,
  type GrowthRow,
  type PoemMetric,
  type PoetMetric,
  type SubmissionsRow,
  type TopPoemRow,
  type TopPoetRow,
} from "@/lib/stats/types";
import { ChartFrame } from "../charts/chart-frame";
import { Donut } from "../charts/donut";
import { HorizontalBarList } from "../charts/horizontal-bar-list";
import type { Series } from "../charts/legend";
import { StackedBarChart } from "../charts/time-series-chart";
import { MetricSwitcher } from "../metric-switcher";
import { isEmpty, useStatsLabels } from "../use-stats-labels";

const CATEGORY_METRICS = ["poems", "views", "favorites"] as const;

export function LeaderboardSection({
  poems,
  poets,
}: {
  poems: Record<PoemMetric, TopPoemRow[]>;
  poets: Record<PoetMetric, TopPoetRow[]>;
}) {
  const { t, format, name, percent } = useStatsLabels();
  const [poemMetric, setPoemMetric] = useState<PoemMetric>("views");
  const [poetMetric, setPoetMetric] = useState<PoetMetric>("views");
  const poemRows = poems[poemMetric];
  const poetRows = poets[poetMetric];

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <ChartFrame
        title={t("topPoemsTitle")}
        info={t("topPoemsInfo")}
        table={{
          name: `top-poems-${poemMetric}`,
          columns: [
            { key: "number", label: "#" },
            { key: "title", label: t("poem") },
            { key: "poet", label: t("poet") },
            { key: "value", label: t(`by_${poemMetric}`) },
          ],
          rows: poemRows.map((row) => ({
            number: row.poem_number,
            title: row.title,
            poet: name(row.poet_name_am, row.poet_name_en),
            value: row.value,
          })),
        }}
        controls={
          <MetricSwitcher
            label={t("chooseMetric")}
            value={poemMetric}
            onChange={setPoemMetric}
            options={POEM_METRICS.map((value) => ({ value, label: t(`by_${value}`) }))}
          />
        }
        empty={poemRows.length === 0}
      >
        <HorizontalBarList
          label={t("topPoemsTitle")}
          items={poemRows.map((row) => ({
            key: row.poem_id,
            label: `#${row.poem_number} ${row.title}`,
            sublabel: name(row.poet_name_am, row.poet_name_en) ?? undefined,
            value: row.value,
            display: poemMetric === "favorite_rate" ? percent(row.value) : format.number(row.value),
            href: `/poems/${row.poem_id}`,
          }))}
        />
      </ChartFrame>
      <ChartFrame
        title={t("topPoetsTitle")}
        info={t("topPoetsInfo")}
        table={{
          name: `top-poets-${poetMetric}`,
          columns: [
            { key: "poet", label: t("poet") },
            { key: "value", label: t(`by_${poetMetric}`) },
          ],
          rows: poetRows.map((row) => ({
            poet: name(row.poet_name_am, row.poet_name_en),
            value: row.value,
          })),
        }}
        controls={
          <MetricSwitcher
            label={t("chooseMetric")}
            value={poetMetric}
            onChange={setPoetMetric}
            options={POET_METRICS.map((value) => ({ value, label: t(`by_${value}`) }))}
          />
        }
        empty={poetRows.length === 0}
      >
        <HorizontalBarList
          label={t("topPoetsTitle")}
          slot={2}
          items={poetRows.map((row) => ({
            key: row.poet_id,
            label: name(row.poet_name_am, row.poet_name_en) ?? "",
            value: row.value,
            display: format.number(row.value),
            href: `/poets/${row.poet_id}`,
          }))}
        />
      </ChartFrame>
    </div>
  );
}

export function ContentTrendsSection({
  categories,
  submissions,
  growth,
  newPoemsBefore,
  granularity,
}: {
  categories: CategoryRow[];
  submissions: SubmissionsRow[];
  growth: GrowthRow[];
  /** Poems that already existed when the range starts. */
  newPoemsBefore: number;
  granularity: Granularity;
}) {
  const { t, name, timeTable } = useStatsLabels();
  const [metric, setMetric] = useState<(typeof CATEGORY_METRICS)[number]>("views");

  const mix = categories.map((row, i) => ({
    ...row,
    key: String(i),
    label: name(row.category_name_am, row.category_name_en) ?? t("noCategory"),
  }));
  const kinds: Series[] = [
    { key: "own_poem", label: t("ownPoem"), slot: 1 },
    { key: "other_poet", label: t("otherPoet"), slot: 2 },
  ];
  const added = growth.map((row, i) => ({
    bucket: row.bucket,
    poems: row.poems - (i === 0 ? newPoemsBefore : growth[i - 1].poems),
  }));
  const addedSeries: Series[] = [{ key: "poems", label: t("metric_new_poems"), slot: 1 }];

  return (
    <div className="mt-4 grid gap-4 lg:grid-cols-2">
      <ChartFrame
        className="lg:col-span-2"
        title={t("categoryTitle")}
        subtitle={t("categorySubtitle")}
        table={{
          name: "categories",
          columns: [
            { key: "label", label: t("category") },
            ...CATEGORY_METRICS.map((key) => ({ key, label: t(`by_${key}`) })),
          ],
          rows: mix.map(({ label, poems, views, favorites }) => ({ label, poems, views, favorites })),
        }}
        controls={
          <MetricSwitcher
            label={t("chooseMetric")}
            value={metric}
            onChange={setMetric}
            options={CATEGORY_METRICS.map((value) => ({ value, label: t(`by_${value}`) }))}
          />
        }
        empty={mix.every((row) => row[metric] === 0)}
      >
        <Donut
          label={t("categoryTitle")}
          otherLabel={t("other")}
          totalLabel={t(`by_${metric}`)}
          slices={mix.map((row) => ({ key: row.key, label: row.label, value: row[metric] }))}
        />
      </ChartFrame>
      <ChartFrame
        title={t("submissionKindTitle")}
        info={t("submissionKindInfo")}
        table={timeTable("submission-kind", submissions, kinds, granularity)}
        empty={isEmpty(submissions, ["own_poem", "other_poet"])}
      >
        <StackedBarChart data={submissions} series={kinds} granularity={granularity} label={t("submissionKindTitle")} />
      </ChartFrame>
      <ChartFrame
        title={t("newPoemsTitle")}
        table={timeTable("new-poems", added, addedSeries, granularity)}
        empty={isEmpty(added, ["poems"])}
      >
        <StackedBarChart data={added} series={addedSeries} granularity={granularity} label={t("newPoemsTitle")} />
      </ChartFrame>
    </div>
  );
}
