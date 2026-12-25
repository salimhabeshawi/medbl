"use client";

import Link from "next/link";
import { slotColor, type Slot } from "./palette";

export type BarItem = { key: string; label: string; sublabel?: string; value: number; display: string; href?: string };

/** Ranked or grouped values; every bar carries its own number. */
export function HorizontalBarList({ items, slot = 1, label, max }: { items: BarItem[]; slot?: Slot; label: string; max?: number }) {
  const top = max ?? Math.max(0, ...items.map((item) => item.value));
  return (
    <ol aria-label={label} className="flex flex-col gap-3">
      {items.map((item) => (
        <li key={item.key} className="group text-sm">
          <div className="flex items-baseline justify-between gap-3">
            <span className="min-w-0 truncate">
              {item.href ? (
                <Link href={item.href} className="font-medium underline-offset-4 hover:underline focus-visible:underline">
                  {item.label}
                </Link>
              ) : (
                <span className="font-medium">{item.label}</span>
              )}
              {item.sublabel ? <span className="text-muted-foreground"> · {item.sublabel}</span> : null}
            </span>
            <span className="shrink-0 font-semibold tabular-nums">{item.display}</span>
          </div>
          <div className="mt-1.5 h-2 rounded-r-sm" aria-hidden="true">
            <div
              className="chart-grow h-full rounded-r-sm group-hover:opacity-80"
              style={{
                width: `${top > 0 ? Math.max(item.value > 0 ? 1 : 0, (100 * item.value) / top) : 0}%`,
                backgroundColor: slotColor(slot),
              }}
            />
          </div>
        </li>
      ))}
    </ol>
  );
}
