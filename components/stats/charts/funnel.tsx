"use client";

import { useFormatter } from "next-intl";
import { HorizontalBarList } from "./horizontal-bar-list";

export type FunnelStep = { key: string; label: string; users: number; pct: number };

/** Steps as bars against the first one, with the share that got there. */
export function Funnel({ steps, label }: { steps: FunnelStep[]; label: string }) {
  const format = useFormatter();
  return (
    <HorizontalBarList
      label={label}
      max={steps[0]?.users}
      items={steps.map((step) => ({
        key: step.key,
        label: step.label,
        sublabel: format.number(step.users),
        value: step.users,
        display: format.number(step.pct / 100, { style: "percent", maximumFractionDigits: 1 }),
      }))}
    />
  );
}
