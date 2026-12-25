import { z } from "zod";

/**
 * URL state for the stats dashboard. Pure date-string arithmetic: days are
 * Africa/Addis_Ababa calendar days (UTC+3 all year), weeks start on Monday,
 * and `from` / `to` are both inclusive.
 */
export const GRANULARITIES = ["day", "week", "month", "year"] as const;
export const PRESETS = ["7d", "30d", "12w", "90d", "12m", "all", "custom"] as const;
/** Mirrors the cap in stats_buckets(). */
export const MAX_BUCKETS = 400;

export type Granularity = (typeof GRANULARITIES)[number];
export type Preset = (typeof PRESETS)[number];

export type StatsRange = {
  granularity: Granularity;
  preset: Preset;
  from: string;
  to: string;
  compare: boolean;
};

export type RangeContext = {
  today: string;
  /** Earliest day with any data; "All time" starts here. */
  firstDay: string;
};

export type RawParams = Record<string, string | string[] | undefined>;

const DEFAULT_PRESET: Record<Granularity, Exclude<Preset, "custom">> = {
  day: "30d",
  week: "12w",
  month: "12m",
  year: "all",
};

export function todayInAddis(now: Date = new Date()): string {
  return new Date(now.getTime() + 3 * 3_600_000).toISOString().slice(0, 10);
}

function toDate(day: string): Date {
  return new Date(`${day}T00:00:00Z`);
}

function toDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addDays(day: string, count: number): string {
  const date = toDate(day);
  date.setUTCDate(date.getUTCDate() + count);
  return toDay(date);
}

export function bucketStart(day: string, granularity: Granularity): string {
  if (granularity === "week") return addDays(day, -((toDate(day).getUTCDay() + 6) % 7));
  if (granularity === "month") return `${day.slice(0, 7)}-01`;
  if (granularity === "year") return `${day.slice(0, 4)}-01-01`;
  return day;
}

export function countBuckets(from: string, to: string, granularity: Granularity): number {
  const start = toDate(bucketStart(from, granularity));
  const end = toDate(bucketStart(to, granularity));
  const years = end.getUTCFullYear() - start.getUTCFullYear();
  if (granularity === "year") return years + 1;
  if (granularity === "month") return years * 12 + end.getUTCMonth() - start.getUTCMonth() + 1;
  const days = Math.round((end.getTime() - start.getTime()) / 86_400_000);
  return (granularity === "week" ? days / 7 : days) + 1;
}

export function fitsBucketCap(from: string, to: string, granularity: Granularity): boolean {
  return countBuckets(from, to, granularity) <= MAX_BUCKETS;
}

export function presetRange(
  preset: Exclude<Preset, "custom">,
  granularity: Granularity,
  { today, firstDay }: RangeContext,
): { from: string; to: string } {
  let from: string;
  if (preset === "all") from = firstDay < today ? firstDay : today;
  else if (preset === "12m") {
    const date = toDate(granularity === "month" ? bucketStart(today, "month") : today);
    if (granularity === "month") date.setUTCMonth(date.getUTCMonth() - 11);
    else date.setUTCDate(date.getUTCDate() - 364);
    from = toDay(date);
  } else if (preset === "12w") from = addDays(bucketStart(today, "week"), -77);
  else from = addDays(today, 1 - Number.parseInt(preset, 10));
  // Start on a bucket boundary so the first bucket is never a partial one.
  return { from: bucketStart(from, granularity), to: today };
}

const daySchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((day) => {
    const date = toDate(day);
    return !Number.isNaN(date.getTime()) && toDay(date) === day;
  });

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/** Never throws: anything invalid falls back to the last 30 days by day. */
export function parseStatsRange(params: RawParams, context: RangeContext): StatsRange {
  const granularity = z.enum(GRANULARITIES).catch("day").parse(first(params.g));
  const compare = first(params.compare) !== "0";
  const fallback = DEFAULT_PRESET[granularity];
  let preset = z.enum(PRESETS).catch(fallback).parse(first(params.preset));

  if (preset === "custom") {
    const from = daySchema.safeParse(first(params.from));
    const to = daySchema.safeParse(first(params.to));
    if (
      from.success &&
      to.success &&
      from.data <= to.data &&
      from.data >= "2000-01-01" &&
      to.data <= context.today &&
      fitsBucketCap(from.data, to.data, granularity)
    ) {
      return { granularity, preset, from: from.data, to: to.data, compare };
    }
    preset = fallback;
  }

  const range = presetRange(preset, granularity, context);
  if (fitsBucketCap(range.from, range.to, granularity)) {
    return { granularity, preset, ...range, compare };
  }
  return { granularity, preset: "30d", ...presetRange("30d", granularity, context), compare };
}

export function statsQuery(range: StatsRange): string {
  const params = new URLSearchParams({ g: range.granularity, preset: range.preset });
  if (range.preset === "custom") {
    params.set("from", range.from);
    params.set("to", range.to);
  }
  if (!range.compare) params.set("compare", "0");
  return params.toString();
}

/** Switching granularity uses its default range, but keeps a custom one that fits. */
export function withGranularity(
  range: StatsRange,
  granularity: Granularity,
  context: RangeContext,
): StatsRange {
  if (range.preset === "custom" && fitsBucketCap(range.from, range.to, granularity)) {
    return { ...range, granularity };
  }
  const preset = DEFAULT_PRESET[granularity];
  return {
    ...range,
    granularity,
    preset,
    ...presetRange(preset, granularity, context),
  };
}

/** The half-open timestamps the stats RPCs expect. */
export function rpcRange(range: Pick<StatsRange, "from" | "to">) {
  return {
    p_from: `${range.from}T00:00:00+03:00`,
    p_to: `${addDays(range.to, 1)}T00:00:00+03:00`,
  };
}

/** The preceding period of equal length, as stats_kpis() defines it. */
export function previousRange(range: Pick<StatsRange, "from" | "to">) {
  const days = countBuckets(range.from, range.to, "day");
  return { from: addDays(range.from, -days), to: addDays(range.from, -1) };
}
