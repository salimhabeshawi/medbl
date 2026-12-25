import { scaleBand, scaleLinear, scalePoint } from "d3-scale";
import { area, curveMonotoneX, line, stack } from "d3-shape";

export type ChartKind = "line" | "area" | "stacked";
export type ChartDatum = { bucket: string } & Record<string, string | number>;
export type Box = { width: number; height: number; top: number; right: number; bottom: number; left: number };

const MAX_BAR_WIDTH = 24;

function num(datum: ChartDatum, key: string): number {
  return Number(datum[key]) || 0;
}

export type TimeChart = {
  xs: number[];
  yTicks: { value: number; y: number }[];
  xTickIndexes: number[];
  baseline: number;
  paths: { key: string; line: string; area: string }[];
  points: { key: string; ys: number[] }[];
  bars: { key: string; index: number; x: number; y: number; width: number; height: number; top: boolean }[];
};

/** All geometry for a time chart. d3 computes; React renders the result. */
export function buildTimeChart(
  data: ChartDatum[],
  keys: string[],
  kind: ChartKind,
  box: Box,
): TimeChart {
  const left = box.left;
  const right = Math.max(box.width - box.right, left + 1);
  const baseline = box.height - box.bottom;
  const domain = data.map((_, i) => i);
  const stacked = kind === "stacked";

  const max = Math.max(
    0,
    ...data.map((d) =>
      stacked
        ? keys.reduce((sum, key) => sum + num(d, key), 0)
        : Math.max(0, ...keys.map((key) => num(d, key))),
    ),
  );
  const y = scaleLinear().domain([0, max || 1]).nice(4).range([baseline, box.top]);
  const yTicks = y
    .ticks(4)
    .filter((value) => max > 4 || Number.isInteger(value))
    .map((value) => ({ value, y: y(value) }));

  const band = scaleBand<number>().domain(domain).range([left, right]).paddingInner(0.25).paddingOuter(0.1);
  const point = scalePoint<number>().domain(domain).range([left, right]).padding(data.length === 1 ? 0.5 : 0);
  const xs = domain.map((i) => (stacked ? band(i)! + band.bandwidth() / 2 : point(i)!));

  // About one label per 64px, thinned rather than rotated.
  const every = Math.max(1, Math.ceil(data.length / Math.max(1, Math.floor((right - left) / 64))));
  const xTickIndexes = domain.filter((i) => i % every === 0);

  const barWidth = Math.max(1, Math.min(band.bandwidth(), MAX_BAR_WIDTH));
  const bars: TimeChart["bars"] = [];
  if (stacked) {
    const layers = stack<ChartDatum>().keys(keys).value(num)(data);
    layers.forEach((layer, layerIndex) =>
      layer.forEach(([low, high], index) => {
        if (high <= low) return;
        const top = !keys.slice(layerIndex + 1).some((key) => num(data[index], key) > 0);
        // 2px surface gap between touching segments.
        const gap = low > 0 ? 2 : 0;
        bars.push({
          key: layer.key,
          index,
          x: xs[index] - barWidth / 2,
          y: y(high),
          width: barWidth,
          height: Math.max(1, y(low) - y(high) - gap),
          top,
        });
      }),
    );
  }

  return {
    xs,
    yTicks,
    xTickIndexes,
    baseline,
    bars,
    points: keys.map((key) => ({ key, ys: data.map((d) => y(num(d, key))) })),
    paths: stacked
      ? []
      : keys.map((key) => ({
          key,
          line:
            line<ChartDatum>()
              .x((_, i) => xs[i])
              .y((d) => y(num(d, key)))
              .curve(curveMonotoneX)(data) ?? "",
          area:
            area<ChartDatum>()
              .x((_, i) => xs[i])
              .y0(baseline)
              .y1((d) => y(num(d, key)))
              .curve(curveMonotoneX)(data) ?? "",
        })),
  };
}

export function nearestIndex(xs: number[], x: number): number {
  let best = 0;
  for (let i = 1; i < xs.length; i++) {
    if (Math.abs(xs[i] - x) < Math.abs(xs[best] - x)) best = i;
  }
  return best;
}
