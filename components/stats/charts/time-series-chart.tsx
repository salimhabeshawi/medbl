"use client";

import { useId, useMemo, useState } from "react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { buildTimeChart, nearestIndex, type ChartDatum, type ChartKind } from "@/lib/stats/chart-math";
import { bucketLabel, bucketTick } from "@/lib/stats/format";
import type { Granularity } from "@/lib/stats/range";
import { Legend, type Series } from "./legend";
import { SLOT_DASH, slotColor } from "./palette";
import { ChartTooltip } from "./tooltip";
import { useChartSize } from "./use-chart-size";

export type TimeSeriesProps = {
  data: ChartDatum[];
  series: Series[];
  granularity: Granularity;
  /** Names the chart for assistive technology. */
  label: string;
  height?: number;
};

/** Rounded top, square baseline. */
function barPath(x: number, y: number, w: number, h: number): string {
  const r = Math.min(4, w / 2, h);
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
}

function TimeSeriesChart({ data, series, granularity, label, height = 240, kind }: TimeSeriesProps & { kind: ChartKind }) {
  const t = useTranslations("Stats");
  const format = useFormatter();
  const locale = useLocale();
  const clipId = useId();
  const { ref, width } = useChartSize<HTMLDivElement>();
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set());
  const [active, setActive] = useState<number | null>(null);

  const visible = useMemo(() => series.filter((item) => !hidden.has(item.key)), [series, hidden]);
  const chart = useMemo(
    () =>
      buildTimeChart(data, visible.map((item) => item.key), kind, {
        width,
        height,
        top: 12,
        right: 12,
        bottom: 26,
        left: 44,
      }),
    [data, visible, kind, width, height],
  );

  const slots = new Map(series.map((item) => [item.key, item.slot]));
  const shape = kind === "stacked" ? "block" : "line";
  const index = active !== null && active < data.length ? active : null;
  const rows =
    index === null
      ? []
      : visible.map((item) => ({
          key: item.key,
          label: item.label,
          slot: item.slot,
          value: format.number(Number(data[index][item.key]) || 0),
        }));

  const summary = [
    label,
    ...series.map((item) =>
      t("chartSummary", {
        name: item.label,
        last: Number(data.at(-1)?.[item.key]) || 0,
        max: Math.max(0, ...data.map((d) => Number(d[item.key]) || 0)),
      }),
    ),
  ].join(". ");

  function toggle(key: string) {
    setHidden((current) => {
      const next = new Set(current);
      if (!next.delete(key) && next.size < series.length - 1) next.add(key);
      return next;
    });
  }

  function onKeyDown(event: React.KeyboardEvent) {
    const last = data.length - 1;
    const moves: Record<string, number> = {
      ArrowRight: Math.min((index ?? -1) + 1, last),
      ArrowLeft: Math.max((index ?? last + 1) - 1, 0),
      Home: 0,
      End: last,
    };
    if (event.key === "Escape") setActive(null);
    if (!(event.key in moves)) return;
    event.preventDefault();
    setActive(moves[event.key]);
  }

  return (
    <div>
      {series.length > 1 ? (
        <Legend series={series} hidden={hidden} onToggle={toggle} shape={shape} />
      ) : null}
      <div
        ref={ref}
        role="group"
        aria-label={t("chartKeyboardHint", { label })}
        tabIndex={0}
        onKeyDown={onKeyDown}
        onBlur={() => setActive(null)}
        onPointerMove={(event) =>
          setActive(nearestIndex(chart.xs, event.clientX - event.currentTarget.getBoundingClientRect().left))
        }
        onPointerLeave={() => setActive(null)}
        className="relative touch-pan-y rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
        style={{ height }}
      >
        <svg role="img" aria-label={summary} viewBox={`0 0 ${width} ${height}`} width="100%" height={height} className="block">
          <defs>
            <clipPath id={clipId}>
              <rect className="chart-reveal" width={width} height={height} />
            </clipPath>
          </defs>
          {chart.yTicks.map((tick) => (
            <g key={tick.value}>
              <line x1={44} x2={width - 12} y1={tick.y} y2={tick.y} stroke="var(--border)" strokeOpacity={0.6} />
              <text x={38} y={tick.y} dy="0.32em" textAnchor="end" className="fill-muted-foreground text-[11px] tabular-nums">
                {format.number(tick.value, { notation: tick.value >= 10_000 ? "compact" : "standard" })}
              </text>
            </g>
          ))}
          {chart.xTickIndexes.map((i) => (
            <text key={i} x={chart.xs[i]} y={height - 6} textAnchor="middle" className="fill-muted-foreground text-[11px]">
              {bucketTick(data[i].bucket, granularity, locale)}
            </text>
          ))}
          <g clipPath={`url(#${escapeId(clipId)})`}>
            {chart.bars.map((bar) => (
              <path
                key={`${bar.key}-${bar.index}`}
                d={bar.top ? barPath(bar.x, bar.y, bar.width, bar.height) : `M${bar.x},${bar.y}h${bar.width}v${bar.height}h${-bar.width}Z`}
                fill={slotColor(slots.get(bar.key)!)}
                opacity={index === null || index === bar.index ? 1 : 0.55}
              />
            ))}
            {chart.paths.map((path) => (
              <g key={path.key}>
                {kind === "area" ? <path d={path.area} fill={slotColor(slots.get(path.key)!)} opacity={0.1} /> : null}
                <path
                  d={path.line}
                  fill="none"
                  stroke={slotColor(slots.get(path.key)!)}
                  strokeWidth={2}
                  strokeDasharray={SLOT_DASH[slots.get(path.key)!]}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            ))}
          </g>
          {kind !== "stacked"
            ? chart.points.map((point) =>
                (index === null ? (data.length === 1 ? [0] : []) : [index]).map((i) => (
                  <circle key={`${point.key}-${i}`} cx={chart.xs[i]} cy={point.ys[i]} r={4} fill={slotColor(slots.get(point.key)!)} stroke="var(--card)" strokeWidth={2} />
                )),
              )
            : null}
          {index !== null && kind !== "stacked" ? (
            <line x1={chart.xs[index]} x2={chart.xs[index]} y1={12} y2={chart.baseline} stroke="var(--muted-foreground)" strokeOpacity={0.6} />
          ) : null}
        </svg>
        {index !== null ? (
          <>
            <ChartTooltip title={bucketLabel(data[index].bucket, granularity, locale)} rows={rows} x={chart.xs[index]} containerWidth={width} shape={shape} />
            <p className="sr-only" aria-live="polite">
              {bucketLabel(data[index].bucket, granularity, locale)}: {rows.map((row) => `${row.label} ${row.value}`).join(", ")}
            </p>
          </>
        ) : null}
      </div>
    </div>
  );
}

/** useId() output contains characters that need escaping inside url(#…). */
function escapeId(id: string): string {
  return id.replace(/[^\w-]/g, (char) => `\\${char}`);
}

/** Lines over time with a shared crosshair. */
export function LineChart(props: TimeSeriesProps) {
  return <TimeSeriesChart {...props} kind="line" />;
}

/** Lines with a light fill, for running totals. */
export function AreaChart(props: TimeSeriesProps) {
  return <TimeSeriesChart {...props} kind="area" />;
}

/** Parts of a whole per bucket. */
export function StackedBarChart(props: TimeSeriesProps) {
  return <TimeSeriesChart {...props} kind="stacked" />;
}
