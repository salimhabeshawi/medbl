/**
 * The one place that knows what public addresses look like. No "@/" value
 * imports, so `node --test` can load this file.
 */
const FALLBACK_ORIGIN = "https://medbl.et";

export function siteOrigin(raw = process.env.NEXT_PUBLIC_SITE_URL): string {
  return (raw?.trim() || FALLBACK_ORIGIN).replace(/\/+$/, "");
}

/** Absolute canonical URL. Non-Latin characters are percent-encoded. */
export function absoluteUrl(path: string, origin = siteOrigin()): string {
  const url = new URL(path, `${origin}/`);
  return url.pathname === "/" && !url.search ? `${origin}/` : url.toString();
}

export type PoemRef = { number: number; slug: string };

export const poemPath = ({ number, slug }: PoemRef) =>
  `/poems/${number}/${encodeURIComponent(slug)}`;
export const poetPath = (slug: string) => `/poets/${encodeURIComponent(slug)}`;
export const categoryPath = (slug: string) =>
  `/categories/${encodeURIComponent(slug)}`;
export const letterPath = (kind: "poems" | "poets", letter: string) =>
  `/browse/${kind}/${encodeURIComponent(letter === "#" ? "other" : letter)}`;

/** Poems with lines that end in the letter. */
export const endingPath = (letter: string) => `/browse/endings/${encodeURIComponent(letter)}`;

/** Page 1 has no parameter, so it never competes with "?page=1". */
export const pagePath = (path: string, page: number) =>
  page > 1 ? `${path}?page=${page}` : path;

export function decodeSegment(segment: string): string {
  try {
    return decodeURIComponent(segment).normalize("NFC");
  } catch {
    return "";
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (value: string) => UUID.test(value);

/** A poem number from the address, or null. Rejects "007", "1.5", and overflow. */
export function parsePoemNumber(segment: string): number | null {
  if (!/^[1-9]\d{0,8}$/.test(segment)) return null;
  return Number(segment);
}

export function parsePage(value: string | string[] | undefined): number {
  const raw = (Array.isArray(value) ? value[0] : value) ?? "";
  return /^[1-9]\d{0,5}$/.test(raw) ? Number(raw) : 1;
}
