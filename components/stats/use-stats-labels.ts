"use client";

import { useFormatter, useLocale, useTranslations } from "next-intl";
import type { ChartDatum } from "@/lib/stats/chart-math";
import { bucketLabel } from "@/lib/stats/format";
import type { Granularity } from "@/lib/stats/range";
import type { ChartTable } from "./charts/chart-frame";
import type { Series } from "./charts/legend";

/** Shared formatting for the stats sections, in the live UI language. */
export function useStatsLabels() {
  const t = useTranslations("Stats");
  const format = useFormatter();
  const locale = useLocale();

  return {
    t,
    format,
    locale,
    /** Stored bilingual names: the UI language first, then the other one. */
    name(am: string | null, en: string | null): string | null {
      return (locale === "am" ? am || en : en || am) || null;
    },
    percent(value: number | null): string {
      return value === null
        ? "–"
        : format.number(value / 100, { style: "percent", maximumFractionDigits: 1 });
    },
    hours(value: number | null): string {
      if (value === null) return "–";
      return value >= 48
        ? t("days", { count: Math.round(value / 24) })
        : t("hours", { count: value });
    },
    timeTable(
      name: string,
      data: ChartDatum[],
      series: Pick<Series, "key" | "label">[],
      granularity: Granularity,
    ): ChartTable {
      return {
        name,
        columns: [{ key: "bucket", label: t(`g_${granularity}`) }, ...series],
        rows: data.map((row) => ({ ...row, bucket: bucketLabel(row.bucket, granularity, locale) })),
      };
    },
  };
}

export function isEmpty(data: ChartDatum[], keys: string[]): boolean {
  return data.every((row) => keys.every((key) => !row[key]));
}
