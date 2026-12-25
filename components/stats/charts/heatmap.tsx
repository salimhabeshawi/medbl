"use client";

import { Fragment } from "react";
import { cn } from "cn";
import { sequentialColor } from "./palette";

export type HeatCell = {
  /** Position on the color scale, 0 to 1. */
  share: number;
  /** Full description, shown on hover and focus and read by screen readers. */
  title: string;
  text?: string;
  highlight?: boolean;
};

/** Rows by columns on a one-hue scale. Null cells have no data yet. */
export function Heatmap({
  label,
  rows,
  columns,
  minCell = 18,
}: {
  label: string;
  rows: { key: string; label: string; cells: (HeatCell | null)[] }[];
  /** An empty string hides a column's label. */
  columns: string[];
  minCell?: number;
}) {
  return (
    <div className="overflow-x-auto pb-2" tabIndex={0} role="group" aria-label={label}>
      <div
        role="img"
        aria-label={label}
        className="grid min-w-max gap-0.5"
        style={{ gridTemplateColumns: `max-content repeat(${columns.length}, minmax(${minCell}px, 1fr))` }}
      >
        {rows.map((row) => (
          <Fragment key={row.key}>
            <span className="sticky left-0 z-[1] flex items-center bg-card pr-2 text-xs whitespace-nowrap text-muted-foreground">
              {row.label}
            </span>
            {row.cells.map((cell, index) =>
              cell ? (
                <span
                  key={index}
                  title={cell.title}
                  style={{ backgroundColor: sequentialColor(cell.share) }}
                  className={cn(
                    "flex h-7 items-center justify-center rounded-sm text-[11px] tabular-nums hover:ring-2 hover:ring-foreground/50",
                    cell.share > 0.55 ? "text-primary-foreground" : "text-foreground",
                    cell.highlight && "ring-2 ring-foreground",
                  )}
                >
                  {cell.text}
                </span>
              ) : (
                <span key={index} />
              ),
            )}
          </Fragment>
        ))}
        <span />
        {columns.map((column, index) => (
          <span key={index} className="overflow-visible text-center text-[11px] whitespace-nowrap text-muted-foreground">
            {column}
          </span>
        ))}
      </div>
    </div>
  );
}
