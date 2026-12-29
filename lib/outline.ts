/**
 * The outline of real content: same lengths, same line breaks, no words. Skeletons
 * are the real components filled with outlines, so they always have the shape of what
 * is coming. No "@/" value imports, so `node --test` can load this file.
 */

/** Keys whose text is not shown, or decides how something is drawn. */
const KEEP = /(^|_)(id|slug|number|status|role|table_name|kind|source|restorable_until|reverify_since|operation|letter|family|at|since)$|(Id|Status|At)$|^(id|slug|href)$/;

/** Letters by width in the interface fonts. Each becomes the first one of its group. */
const WIDTHS = [
  "ነሂሃሄረርኑኒናኔንኝኣኦዖዘዛዞየዩያጳጶጻጾ",
  "ወሆሊሌሐሓሕሠሢሣሦሧሴሼቈቤቩቬኩኪኬወዠዡዣዥዹጁጂጄግ",
  "ማሇሎሑሔሗማምሞሟሤሥቍኲዃዉውዱዲመሚሜሡቊዄጠጣጥጦጧሙጡጢጤጨጩጪጫጭጮጬ",
  "iIjltfr",
  "mMwNOQW",
];
const ETHIOPIC = "በ";
const OTHER = "n";

export const blankText = (text: string): string =>
  text
    .replace(/\p{Nd}/gu, "0")
    .replace(
      /\p{L}/gu,
      (letter) =>
        WIDTHS.find((group) => group.includes(letter))?.[0] ??
        (/\p{Script=Ethiopic}/u.test(letter) ? ETHIOPIC : OTHER),
    );

function blankList(items: string[]): string[] {
  const seen = new Set<string>();
  return items.map((item) => {
    let text = blankText(item);
    // React needs different keys, even where the lengths are the same.
    while (seen.has(text)) text += "n";
    seen.add(text);
    return text;
  });
}

/** A copy of the data with every shown text blanked. */
export function outlineOf<T>(value: T): T {
  if (Array.isArray(value)) {
    return (
      value.length > 0 && value.every((item) => typeof item === "string")
        ? blankList(value)
        : value.map((item) => (typeof item === "string" ? blankText(item) : outlineOf(item)))
    ) as T;
  }
  if (value === null || typeof value !== "object" || value instanceof Date) return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [
      key,
      typeof item === "string" ? (KEEP.test(key) ? item : blankText(item)) : outlineOf(item),
    ]),
  ) as T;
}

/** Cards show four lines and whether more follow, so an outline needs only five. */
export function cardOutline<T extends { poem: { title: string; body?: string } }>(
  card: T,
  title: string = card.poem.title,
): T {
  const body = card.poem.body?.trimEnd().split(/\r?\n/).slice(0, 5).join("\n");
  return outlineOf({ ...card, poem: { ...card.poem, title, body } });
}

/** How many entries one page of a list holds. */
export const countOnPage = (total: number, perPage: number, page: number): number =>
  Math.max(0, Math.min(perPage, total - (page - 1) * perPage));
