import { curveMonotoneX, line } from "d3-shape";

/** Tiny decorative trend; the number beside it carries the value. */
export function Sparkline({ values }: { values: number[] }) {
  if (values.length < 2) return <div className="h-8" />;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const x = (i: number) => 3 + (i * 114) / (values.length - 1);
  const y = (value: number) => (max === min ? 16 : 28 - (24 * (value - min)) / (max - min));
  return (
    <svg viewBox="0 0 120 32" className="h-8 w-full" preserveAspectRatio="none" aria-hidden="true">
      <path
        d={line<number>().x((_, i) => x(i)).y(y).curve(curveMonotoneX)(values) ?? ""}
        fill="none"
        stroke="var(--chart-1)"
        strokeWidth={2}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
