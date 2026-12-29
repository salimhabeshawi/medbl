/** Axis ghost lines, the shape of a chart that has not been drawn yet. */
export function ChartGhost({ height = 240 }: { height?: number }) {
  return (
    <div
      className="flex flex-col justify-between pb-6 pl-11"
      style={{ height }}
      aria-hidden="true"
    >
      {Array.from({ length: 5 }, (_, i) => (
        <div key={i} className="border-t border-border/60" />
      ))}
    </div>
  );
}
