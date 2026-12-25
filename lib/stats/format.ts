import type { Granularity } from "./range";

/** Dates stay Gregorian in both languages; only the names are localized. */
function intlLocale(locale: string): string {
  return locale === "en" ? "en-US" : "am-ET-u-ca-gregory-nu-latn";
}

const cache = new Map<string, Intl.DateTimeFormat>();

function formatDate(day: string, locale: string, options: Intl.DateTimeFormatOptions): string {
  const key = `${locale}:${JSON.stringify(options)}`;
  let formatter = cache.get(key);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(intlLocale(locale), { ...options, timeZone: "UTC" });
    cache.set(key, formatter);
  }
  return formatter.format(new Date(`${day}T00:00:00Z`));
}

/** Short axis label for a bucket. */
export function bucketTick(day: string, granularity: Granularity, locale: string): string {
  if (granularity === "year") return day.slice(0, 4);
  if (granularity === "month") return formatDate(day, locale, { month: "short", year: "2-digit" });
  return formatDate(day, locale, { month: "short", day: "numeric" });
}

/** Full label for tooltips, tables, and insights. */
export function bucketLabel(day: string, granularity: Granularity, locale: string): string {
  if (granularity === "year") return day.slice(0, 4);
  if (granularity === "month") return formatDate(day, locale, { month: "long", year: "numeric" });
  return formatDate(day, locale, { month: "short", day: "numeric", year: "numeric" });
}

/** ISO weekday, 1 = Monday. */
export function weekdayName(weekday: number, locale: string, style: "short" | "long"): string {
  // 2024-01-01 was a Monday.
  return formatDate(`2024-01-0${weekday}`, locale, { weekday: style });
}

export function hourLabel(hour: number): string {
  return `${String(hour).padStart(2, "0")}:00`;
}

export function formatBytes(bytes: number): string {
  const mb = bytes / (1024 * 1024);
  return mb >= 1 ? `${mb.toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`;
}
