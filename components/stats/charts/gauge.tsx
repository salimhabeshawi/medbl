import { CircleAlert, CircleCheck, TriangleAlert } from "lucide-react";

export type GaugeState = "ok" | "warning" | "critical";

/** Warning above 70% of the limit, critical above 90%. */
export function gaugeState(value: number, limit: number): GaugeState {
  const share = value / limit;
  return share > 0.9 ? "critical" : share > 0.7 ? "warning" : "ok";
}

const LOOK = {
  ok: { color: "var(--secondary)", Icon: CircleCheck },
  warning: { color: "var(--chart-3)", Icon: TriangleAlert },
  critical: { color: "var(--destructive)", Icon: CircleAlert },
};

/** Usage against a limit, with the state in words as well as color. */
export function Gauge({
  label,
  value,
  limit,
  display,
  stateLabel,
}: {
  label: string;
  value: number;
  limit: number;
  display: string;
  stateLabel: string;
}) {
  const { color, Icon } = LOOK[gaugeState(value, limit)];
  const pct = Math.min(100, (100 * value) / limit);
  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="text-sm font-medium">{label}</p>
        <p className="flex items-center gap-1.5 text-sm">
          <Icon className="size-4" style={{ color }} aria-hidden="true" />
          {stateLabel}
        </p>
      </div>
      <div
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={limit}
        aria-valuenow={value}
        aria-valuetext={`${display}, ${stateLabel}`}
        className="mt-3 h-3 overflow-hidden rounded-full"
        style={{ backgroundColor: `color-mix(in oklab, ${color} 20%, var(--card))` }}
      >
        <div className="chart-grow h-full rounded-full" style={{ width: `${Math.max(pct, 0.5)}%`, backgroundColor: color }} />
      </div>
      <p className="mt-2 text-sm text-muted-foreground tabular-nums">{display}</p>
    </div>
  );
}
