"use client";

import { useMemo, useState } from "react";
import { arc, pie } from "d3-shape";
import { useFormatter } from "next-intl";
import { slotColor, type Slot } from "./palette";

export type DonutSlice = { key: string; label: string; value: number };

const SIZE = 180;

/** Shares of a whole: the four largest, with the rest folded into "Other". */
export function Donut({ slices, otherLabel, totalLabel, label }: { slices: DonutSlice[]; otherLabel: string; totalLabel: string; label: string }) {
  const format = useFormatter();
  const [active, setActive] = useState<string | null>(null);

  const parts = useMemo(() => {
    const sorted = slices.filter((slice) => slice.value > 0).sort((a, b) => b.value - a.value);
    const shown = sorted.length > 5 ? sorted.slice(0, 4) : sorted;
    const rest = sorted.slice(shown.length).reduce((sum, slice) => sum + slice.value, 0);
    const all = shown.map((slice, i) => ({ ...slice, color: slotColor((i + 1) as Slot) }));
    if (rest > 0) all.push({ key: "__other", label: otherLabel, value: rest, color: "var(--muted-foreground)" });
    const path = arc<{ startAngle: number; endAngle: number }>()
      .innerRadius(SIZE / 2 - 24)
      .outerRadius(SIZE / 2 - 2)
      .cornerRadius(3)
      .padAngle(all.length > 1 ? 0.025 : 0);
    const angles = pie<(typeof all)[number]>().value((slice) => slice.value).sort(null)(all);
    return all.map((slice, i) => ({ ...slice, d: path(angles[i]) ?? "" }));
  }, [slices, otherLabel]);

  const total = parts.reduce((sum, part) => sum + part.value, 0);
  const share = (value: number) => format.number(value / (total || 1), { style: "percent", maximumFractionDigits: 0 });
  const current = parts.find((part) => part.key === active);

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row">
      <svg
        role="img"
        aria-label={`${label}: ${parts.map((part) => `${part.label} ${share(part.value)}`).join(", ")}`}
        viewBox={`${-SIZE / 2} ${-SIZE / 2} ${SIZE} ${SIZE}`}
        className="size-44 shrink-0"
      >
        {parts.map((part) => (
          <path
            key={part.key}
            d={part.d}
            fill={part.color}
            opacity={active === null || active === part.key ? 1 : 0.45}
            onPointerEnter={() => setActive(part.key)}
            onPointerLeave={() => setActive(null)}
          />
        ))}
        <text textAnchor="middle" dy="-0.1em" className="fill-foreground text-2xl font-semibold">
          {format.number(current?.value ?? total)}
        </text>
        <text textAnchor="middle" dy="1.5em" className="fill-muted-foreground text-xs">
          {current ? share(current.value) : totalLabel}
        </text>
      </svg>
      <ul className="w-full min-w-0 flex-1 text-sm">
        {parts.map((part) => (
          <li
            key={part.key}
            onPointerEnter={() => setActive(part.key)}
            onPointerLeave={() => setActive(null)}
            className="flex items-center gap-2 border-b border-border/60 py-2 last:border-0"
          >
            <span className="size-2.5 shrink-0 rounded-[2px]" style={{ backgroundColor: part.color }} aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate">{part.label}</span>
            <span className="font-semibold tabular-nums">{format.number(part.value)}</span>
            <span className="w-10 text-right text-muted-foreground tabular-nums">{share(part.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
