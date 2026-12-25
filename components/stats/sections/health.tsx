"use client";

import { CircleCheck, Clock, TriangleAlert } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { formatBytes } from "@/lib/stats/format";
import type { CapacityStats, HealthRow } from "@/lib/stats/types";
import { ChartFrame } from "../charts/chart-frame";
import { Gauge, gaugeState } from "../charts/gauge";
import { HorizontalBarList } from "../charts/horizontal-bar-list";
import { useStatsLabels } from "../use-stats-labels";

export function HealthSection({ checks, capacity }: { checks: HealthRow[]; capacity: CapacityStats }) {
  const { t, format } = useStatsLabels();
  return (
    <>
      <h3 className="mb-3 text-lg font-semibold">{t("checksTitle")}</h3>
      <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {checks.map(({ check_key, value }) => {
          const Icon = value === null ? Clock : value > 0 ? TriangleAlert : CircleCheck;
          return (
            <Card key={check_key} className="border-border shadow-none">
              <CardContent className="p-4">
                <dt className="flex items-center gap-2 text-sm font-medium">
                  <Icon
                    className={value ? "size-4 shrink-0 text-primary" : "size-4 shrink-0 text-secondary"}
                    aria-hidden="true"
                  />
                  {t(`check_${check_key}`)}
                </dt>
                <dd className="mt-1 text-2xl font-semibold">
                  {value === null ? "–" : format.number(value)}
                </dd>
                <dd className="mt-1 text-sm leading-6 text-muted-foreground">
                  {value === null ? t("checkNotReady") : t(`check_${check_key}_hint`)}
                </dd>
              </CardContent>
            </Card>
          );
        })}
      </dl>

      <h3 className="mt-8 mb-3 text-lg font-semibold">{t("capacityTitle")}</h3>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="border-border shadow-none">
          <CardContent className="space-y-8 p-4 sm:p-5">
            <Gauge
              label={t("dbSize")}
              value={capacity.db_bytes}
              limit={capacity.db_limit_bytes}
              display={t("ofLimit", {
                value: formatBytes(capacity.db_bytes),
                limit: formatBytes(capacity.db_limit_bytes),
              })}
              stateLabel={t(`gauge_${gaugeState(capacity.db_bytes, capacity.db_limit_bytes)}`)}
            />
            <Gauge
              label={t("authUsers")}
              value={capacity.auth_users}
              limit={capacity.mau_limit}
              display={t("ofLimit", {
                value: format.number(capacity.auth_users),
                limit: format.number(capacity.mau_limit),
              })}
              stateLabel={t(`gauge_${gaugeState(capacity.auth_users, capacity.mau_limit)}`)}
            />
          </CardContent>
        </Card>
        <ChartFrame
          title={t("tablesTitle")}
          table={{
            name: "largest-tables",
            columns: [{ key: "name", label: t("tableName") }, { key: "bytes", label: t("bytes") }],
            rows: capacity.tables,
          }}
          empty={capacity.tables.length === 0}
        >
          <HorizontalBarList
            label={t("tablesTitle")}
            items={capacity.tables.map((row) => ({
              key: row.name,
              label: row.name,
              value: row.bytes,
              display: formatBytes(row.bytes),
            }))}
          />
        </ChartFrame>
      </div>
    </>
  );
}
