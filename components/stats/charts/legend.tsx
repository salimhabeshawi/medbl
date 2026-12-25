"use client";

import { cn } from "cn";
import { SLOT_DASH, slotColor, type Slot } from "./palette";

export type Series = { key: string; label: string; slot: Slot };

/** Color key for one series: a dashed stroke for lines, a block for bars. */
export function SeriesKey({ slot, shape }: { slot: Slot; shape: "line" | "block" }) {
  return (
    <svg width="18" height="10" aria-hidden="true" className="shrink-0">
      {shape === "line" ? (
        <line x1="0" x2="18" y1="5" y2="5" stroke={slotColor(slot)} strokeWidth="2" strokeDasharray={SLOT_DASH[slot]} />
      ) : (
        <rect x="4" width="10" height="10" rx="2" fill={slotColor(slot)} />
      )}
    </svg>
  );
}

/** Series names; clicking one hides or shows it. */
export function Legend({
  series,
  hidden,
  onToggle,
  shape,
}: {
  series: Series[];
  hidden: ReadonlySet<string>;
  onToggle: (key: string) => void;
  shape: "line" | "block";
}) {
  return (
    <div className="mb-3 flex flex-wrap gap-x-1 gap-y-1">
      {series.map((item) => (
        <button
          key={item.key}
          type="button"
          aria-pressed={!hidden.has(item.key)}
          onClick={() => onToggle(item.key)}
          className={cn(
            "inline-flex min-h-8 items-center gap-1.5 rounded-md px-2 text-xs text-foreground outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring",
            hidden.has(item.key) && "text-muted-foreground line-through [&_svg]:opacity-30",
          )}
        >
          <SeriesKey slot={item.slot} shape={shape} />
          {item.label}
        </button>
      ))}
    </div>
  );
}
