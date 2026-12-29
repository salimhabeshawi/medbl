"use client";

import { useSearchParams } from "next/navigation";
import { Blank, LoadingView } from "@/components/skeletonize";
import { POEM_METRICS, POET_METRICS, type PoemMetric, type PoetMetric } from "@/lib/stats/types";
import { ContentTrendsSection, LeaderboardSection } from "./sections/content";
import { EngagementSection } from "./sections/engagement";
import { GrowthSection } from "./sections/growth";
import { HealthSection } from "./sections/health";
import { ModerationSection } from "./sections/moderation";
import { KpiSection, TrendsSection } from "./sections/overview";

// The real sections without numbers. ChartFrame draws a ghost while loading.
const Loading = ({ children }: { children: React.ReactNode }) => (
  <LoadingView>
    <Blank>{children}</Blank>
  </LoadingView>
);

const byMetric = <M extends string>(metrics: readonly M[]) =>
  Object.fromEntries(metrics.map((metric) => [metric, []])) as unknown as Record<M, never[]>;

export function KpiSkeleton() {
  return (
    <Loading>
      <KpiSection
        kpis={[]}
        insights={[{ key: "queueClear" }]}
        compare={useSearchParams().get("compare") !== "0"}
        sparks={{}}
      />
    </Loading>
  );
}

export const TrendsSkeleton = () => (
  <Loading>
    <TrendsSection series={{ activity: [], signups: [], submissions: [] }} granularity="day" />
  </Loading>
);

export const GrowthSkeleton = () => (
  <Loading>
    <GrowthSection signups={[]} growth={[]} funnel={[]} cohorts={[]} granularity="day" />
  </Loading>
);

export const LeaderboardSkeleton = () => (
  <Loading>
    <LeaderboardSection
      poems={byMetric<PoemMetric>(POEM_METRICS)}
      poets={byMetric<PoetMetric>(POET_METRICS)}
    />
  </Loading>
);

export const ContentTrendsSkeleton = () => (
  <Loading>
    <ContentTrendsSection
      categories={[]}
      submissions={[]}
      growth={[]}
      newPoemsBefore={0}
      granularity="day"
    />
  </Loading>
);

export const EngagementSkeleton = () => (
  <Loading>
    <EngagementSection activity={[]} stickiness={[]} heatmap={[]} granularity="day" />
  </Loading>
);

export const ModerationSkeleton = () => (
  <Loading>
    <ModerationSection
      stats={{
        pending: 0,
        ages: { under_1d: 0, d1_3: 0, d3_7: 0, over_7d: 0 },
        review_median_hours: null,
        review_p90_hours: null,
        approval_rate: null,
        report_median_hours: null,
        moderators: [],
      }}
      submissions={[]}
      reports={[]}
      granularity="day"
    />
  </Loading>
);

/** The checks stats_content_health() reports. */
const CHECKS = [
  "poems_without_category",
  "poets_without_poems",
  "poems_unviewed_30d",
  "duplicate_titles",
  "submissions_over_7d",
  "reports_over_7d",
  "categories_missing_am",
];

export const HealthSkeleton = () => (
  <Loading>
    <HealthSection
      checks={CHECKS.map((check_key) => ({ check_key, value: 0 }))}
      capacity={{ db_bytes: 0, db_limit_bytes: 1, auth_users: 0, mau_limit: 1, tables: [] }}
    />
  </Loading>
);
