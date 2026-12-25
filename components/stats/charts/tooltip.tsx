"use client";

import { SeriesKey } from "./legend";
import type { Slot } from "./palette";

export type TooltipRow = { key: string; label: string; value: string; slot?: Slot };

const WIDTH = 184;

/** Readout for one position; clamped to the chart so it never overflows. */
export function ChartTooltip({
  title,
  rows,
  x,
  containerWidth,
  shape = "line",
}: {
  title: string;
  rows: TooltipRow[];
  x: number;
  containerWidth: number;
  shape?: "line" | "block";
}) {
  const width = Math.min(WIDTH, containerWidth);
  const flip = x + 12 + width > containerWidth;
  const left = Math.max(0, Math.min(flip ? x - 12 - width : x + 12, containerWidth - width));
  return (
    <div
      data-slot="chart-tooltip"
      className="pointer-events-none absolute top-0 z-10 rounded-lg bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md ring-1 ring-foreground/10"
      style={{ left, width }}
    >
      <p className="mb-1 text-muted-foreground">{title}</p>
      {rows.map((row) => (
        <p key={row.key} className="flex items-center gap-1.5 py-0.5">
          {row.slot ? <SeriesKey slot={row.slot} shape={shape} /> : null}
          <span className="font-semibold tabular-nums">{row.value}</span>
          <span className="min-w-0 truncate text-muted-foreground">{row.label}</span>
        </p>
      ))}
    </div>
  );
}
