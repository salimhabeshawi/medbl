"use client";

import { useEffect, useRef, useState } from "react";
import { ChartNoAxesColumn, Download, Info, Table2 } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { toCsv, type TableColumn, type TableRow } from "@/lib/stats/csv";
import { cn } from "cn";
import { useIsLoadingView } from "@/components/skeletonize";
import { ChartGhost } from "./chart-ghost";

/** One data source for both the accessible table and the CSV file. */
export type ChartTable = { name: string; columns: TableColumn[]; rows: TableRow[] };

function download({ name, columns, rows }: ChartTable) {
  // The BOM makes Excel read Amharic text as UTF-8.
  const url = URL.createObjectURL(new Blob(["\uFEFF", toCsv(columns, rows)], { type: "text/csv;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `medbl-${name}.csv`;
  anchor.click();
  URL.revokeObjectURL(url);
}

/** Heights of the charts drawn in this visit, so that their ghosts are as high. */
const drawnHeights = new Map<string, number>();

/** Card around every chart: title, explanation, table view, CSV, empty state. */
export function ChartFrame({
  title,
  subtitle,
  info,
  table,
  empty: hasNoData = false,
  emptyMessage,
  controls,
  className,
  children,
}: {
  title: string;
  subtitle?: string;
  info?: string;
  table: ChartTable;
  empty?: boolean;
  emptyMessage?: string;
  controls?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  const t = useTranslations("Stats");
  const format = useFormatter();
  const [asTable, setAsTable] = useState(false);
  const [near, setNear] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const chart = useRef<HTMLDivElement>(null);
  // While loading, "no data" only means "no data yet".
  const loading = useIsLoadingView();
  const empty = hasNoData && !loading;

  useEffect(() => {
    if (chart.current) drawnHeights.set(table.name, chart.current.offsetHeight);
  });

  // Charts below the fold are drawn when they come close to the viewport.
  useEffect(() => {
    const node = ref.current;
    if (!node || near) return;
    const observer = new IntersectionObserver(
      (entries) => entries.some((entry) => entry.isIntersecting) && setNear(true),
      { rootMargin: "300px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [near]);

  return (
    <Card ref={ref} data-chart={table.name} className={cn("min-w-0 border-border shadow-none", className)}>
      <CardContent className="min-w-0 p-4 sm:p-5">
        <div className="mb-4 flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-base font-semibold sm:text-lg">{title}</h3>
            {subtitle ? <p className="mt-0.5 text-sm text-muted-foreground">{subtitle}</p> : null}
          </div>
          <div className="flex shrink-0 items-center">
            {info ? (
              <Popover>
                <PopoverTrigger asChild>
                  <Button type="button" variant="ghost" size="icon" aria-label={t("about", { title })}>
                    <Info className="text-muted-foreground" aria-hidden="true" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="end" className="leading-6">{info}</PopoverContent>
              </Popover>
            ) : null}
            {empty ? null : (
              <>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-pressed={asTable}
                  aria-label={t(asTable ? "viewAsChart" : "viewAsTable")}
                  title={t(asTable ? "viewAsChart" : "viewAsTable")}
                  onClick={() => setAsTable(!asTable)}
                >
                  {asTable ? (
                    <ChartNoAxesColumn className="text-muted-foreground" aria-hidden="true" />
                  ) : (
                    <Table2 className="text-muted-foreground" aria-hidden="true" />
                  )}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={t("downloadCsv")}
                  title={t("downloadCsv")}
                  onClick={() => download(table)}
                >
                  <Download className="text-muted-foreground" aria-hidden="true" />
                </Button>
              </>
            )}
          </div>
        </div>
        {controls}
        {empty ? (
          <p className="flex min-h-40 items-center justify-center px-4 text-center text-sm text-muted-foreground">
            {emptyMessage ?? t("empty")}
          </p>
        ) : asTable ? (
          <div className="max-h-96 overflow-auto rounded-md border border-border" tabIndex={0} role="group" aria-label={title}>
            <table className="w-full text-sm">
              <caption className="sr-only">{title}</caption>
              <thead className="sticky top-0 bg-accent text-left">
                <tr>
                  {table.columns.map((column) => (
                    <th key={column.key} scope="col" className="px-3 py-2 font-medium whitespace-nowrap">{column.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {table.rows.map((row, i) => (
                  <tr key={i} className="border-t border-border/60">
                    {table.columns.map((column) => {
                      const value = row[column.key];
                      return (
                        <td key={column.key} className="px-3 py-1.5 tabular-nums">
                          {typeof value === "number" ? format.number(value) : (value ?? "–")}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : near && !loading ? (
          <div ref={chart}>{children}</div>
        ) : (
          <ChartGhost height={drawnHeights.get(table.name)} />
        )}
      </CardContent>
    </Card>
  );
}
