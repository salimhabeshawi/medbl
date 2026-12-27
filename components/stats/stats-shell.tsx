"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { usePublicPathname } from "@/components/use-public-pathname";
import { CalendarDays, SlidersHorizontal } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import type { DateRange } from "react-day-picker";
import { cn } from "cn";
import { useActiveInView } from "@/components/use-active-in-view";
import { LoadingSpinner } from "@/components/loading-spinner";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { bucketLabel, weekdayName } from "@/lib/stats/format";
import {
  fitsBucketCap,
  GRANULARITIES,
  parseStatsRange,
  presetRange,
  PRESETS,
  statsQuery,
  withGranularity,
  type RangeContext,
  type StatsRange,
} from "@/lib/stats/range";

const TABS = ["overview", "growth", "content", "engagement", "moderation", "health"] as const;

/**
 * Control bar, section tabs, and content area. The URL holds all state. While
 * a new range loads, the previous charts stay on screen, dimmed.
 */
export function StatsShell({ context, children }: { context: RangeContext; children: React.ReactNode }) {
  const t = useTranslations("Stats");
  const locale = useLocale();
  const pathname = usePublicPathname();
  const tabsRef = useActiveInView<HTMLElement>(pathname);
  const router = useRouter();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();
  const range = parseStatsRange(Object.fromEntries(searchParams), context);
  const query = statsQuery(range);

  function apply(next: StatsRange) {
    startTransition(() => router.push(`${pathname}?${statsQuery(next)}`, { scroll: false }));
  }

  const summary = `${bucketLabel(range.from, "day", locale)} – ${bucketLabel(range.to, "day", locale)}`;
  const controls = <RangeControls range={range} context={context} pending={pending} onApply={apply} />;

  return (
    <div>
      <div className="sticky top-[53px] z-30 -mx-4 mb-6 border-b border-border bg-background/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 md:top-[61px]">
        <div className="hidden md:block">{controls}</div>
        <div className="md:hidden">
          <Sheet>
            <SheetTrigger asChild>
              <Button type="button" variant="outline" className="h-10 w-full justify-between bg-card">
                <span className="truncate">{t(`g_${range.granularity}`)} · {t(`preset_${range.preset}`)}</span>
                {pending ? <LoadingSpinner /> : <SlidersHorizontal aria-hidden="true" />}
              </Button>
            </SheetTrigger>
            <SheetContent side="bottom" aria-describedby={undefined} className="max-h-[85svh] overflow-y-auto pb-6">
              <SheetHeader className="pb-0"><SheetTitle>{t("rangeOptions")}</SheetTitle></SheetHeader>
              <div className="px-4">{controls}</div>
            </SheetContent>
          </Sheet>
        </div>
        <p className="mt-2 text-xs text-muted-foreground" aria-live="polite">{summary}</p>
      </div>

      <nav ref={tabsRef} aria-label={t("sections")} className="-mx-4 mb-6 flex gap-1 overflow-x-auto border-b border-border px-4 sm:mx-0 sm:px-0">
        {TABS.map((tab) => {
          const href = tab === "overview" ? "/moderate/stats" : `/moderate/stats/${tab}`;
          const active = pathname === href;
          return (
            <Link
              key={tab}
              href={`${href}?${query}`}
              aria-current={active ? "page" : undefined}
              className={cn(
                "shrink-0 border-b-2 px-3 py-2.5 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
                active
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {t(`tab_${tab}`)}
            </Link>
          );
        })}
      </nav>

      <div aria-busy={pending || undefined} className={cn("transition-opacity", pending && "opacity-50")}>
        {children}
      </div>
    </div>
  );
}

function RangeControls({
  range,
  context,
  pending,
  onApply,
}: {
  range: StatsRange;
  context: RangeContext;
  pending: boolean;
  onApply: (range: StatsRange) => void;
}) {
  const t = useTranslations("Stats");
  const presets = PRESETS.filter((preset) => preset !== "custom").map((preset) => {
    const span = presetRange(preset, range.granularity, context);
    return { preset, span, allowed: fitsBucketCap(span.from, span.to, range.granularity) };
  });

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-3">
      <div role="group" aria-label={t("granularity")} className="flex rounded-lg border border-border bg-card p-0.5">
        {GRANULARITIES.map((granularity) => (
          <Button
            key={granularity}
            type="button"
            size="sm"
            variant={range.granularity === granularity ? "default" : "ghost"}
            aria-pressed={range.granularity === granularity}
            disabled={pending}
            onClick={() => onApply(withGranularity(range, granularity, context))}
          >
            {t(`g_${granularity}`)}
          </Button>
        ))}
      </div>
      <div role="group" aria-label={t("period")} className="flex flex-wrap gap-1">
        {presets.map(({ preset, span, allowed }) => (
          <Button
            key={preset}
            type="button"
            size="sm"
            variant={range.preset === preset ? "secondary" : "ghost"}
            aria-pressed={range.preset === preset}
            disabled={pending || !allowed}
            onClick={() => onApply({ ...range, preset, ...span })}
          >
            {t(`preset_${preset}`)}
          </Button>
        ))}
        <CustomRange range={range} context={context} pending={pending} onApply={onApply} />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <Switch
          checked={range.compare}
          disabled={pending}
          onCheckedChange={(compare) => onApply({ ...range, compare })}
        />
        {t("compare")}
      </label>
      {pending ? <LoadingSpinner className="size-4 text-primary" /> : null}
      {presets.some((item) => !item.allowed) ? (
        <p className="w-full text-xs text-muted-foreground">{t("tooManyBuckets")}</p>
      ) : null}
    </div>
  );
}

// The calendar works in local dates; only the calendar day matters.
function fromDay(day: string): Date {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function toDay(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function CustomRange({
  range,
  context,
  pending,
  onApply,
}: {
  range: StatsRange;
  context: RangeContext;
  pending: boolean;
  onApply: (range: StatsRange) => void;
}) {
  const t = useTranslations("Stats");
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<DateRange | undefined>();

  const from = draft?.from ? toDay(draft.from) : null;
  const to = draft?.to ? toDay(draft.to) : from;
  const fits = from && to ? fitsBucketCap(from, to, range.granularity) : true;

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setDraft({ from: fromDay(range.from), to: fromDay(range.to) });
      }}
    >
      <PopoverTrigger asChild>
        <Button
          type="button"
          size="sm"
          variant={range.preset === "custom" ? "secondary" : "ghost"}
          aria-pressed={range.preset === "custom"}
          disabled={pending}
        >
          <CalendarDays aria-hidden="true" />
          {t("preset_custom")}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto">
        <Calendar
          mode="range"
          selected={draft}
          onSelect={setDraft}
          defaultMonth={fromDay(range.to)}
          endMonth={fromDay(context.today)}
          disabled={{ after: fromDay(context.today) }}
          weekStartsOn={1}
          resetOnSelect
          formatters={{
            formatCaption: (month) => bucketLabel(toDay(month), "month", locale),
            formatWeekdayName: (day) => weekdayName(day.getDay() || 7, locale, "short"),
          }}
        />
        <p className="my-2 max-w-64 text-xs text-muted-foreground" role={fits ? undefined : "alert"}>
          {!fits
            ? t("tooManyBuckets")
            : from && to
              ? `${bucketLabel(from, "day", locale)} – ${bucketLabel(to, "day", locale)}`
              : t("pickRange")}
        </p>
        <Button
          type="button"
          className="w-full"
          disabled={!from || !to || !fits}
          onClick={() => {
            if (!from || !to) return;
            setOpen(false);
            onApply({ ...range, preset: "custom", from, to });
          }}
        >
          {t("applyRange")}
        </Button>
      </PopoverContent>
    </Popover>
  );
}
