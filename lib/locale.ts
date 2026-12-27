export const LOCALES = ["am", "en"] as const;
export type AppLocale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: AppLocale = "am";
export const isLocale = (value: unknown): value is AppLocale =>
  value === "am" || value === "en";

/**
 * Pages are stored once per interface language under an internal /am or /en
 * segment that proxy.ts adds. While such a page is being stored,
 * usePathname() still includes it; in the browser it never does.
 */
export const publicPathname = (pathname: string) =>
  pathname.replace(/^\/(?:am|en)(?=\/|$)/, "") || "/";
