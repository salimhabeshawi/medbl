/**
 * Text shown to search engines and in link previews. Pure functions without
 * "@/" value imports, so `node --test` can load this file.
 */
export const SITE_NAME = "መድብል";
export const TITLE_MAX = 60;
export const DESCRIPTION_MAX = 160;

const graphemes = (text: string) => [...text];

/** Cuts at a word boundary and adds "…". Never cuts inside a word unless the first word alone is too long. */
export function truncateWords(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  const chars = graphemes(clean);
  if (chars.length <= max) return clean;
  const head = chars.slice(0, max - 1).join("");
  const next = chars[max - 1];
  const lastSpace = head.lastIndexOf(" ");
  const cut = next === " " || lastSpace <= 0 ? head : head.slice(0, lastSpace);
  return `${cut.replace(/[\s,፣፤፥፡:;—–-]+$/u, "")}…`;
}

/** The poem's lines without blank ones, exactly as written. */
export function poemLines(body: string): string[] {
  return body
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

/** The poem as stanzas of lines. Blank lines separate stanzas. */
export function poemStanzas(body: string): string[][] {
  return body
    .replace(/\r\n?/g, "\n")
    .split(/\n[^\S\n]*(?:\n[^\S\n]*)+/)
    .map((stanza) => stanza.split("\n").map((line) => line.trimEnd()))
    .map((lines) => lines.filter((line, index) => line !== "" || (index > 0 && index < lines.length - 1)))
    .filter((lines) => lines.length > 0);
}

// Mirrors public.poem_display_title() in the database.
const UNTITLED = new Set([
  "", "ርዕስአልባ", "ርእስአልባ", "ርዕስየለውም", "ርእስየለውም", "ርዕስየሌለው", "ርእስየሌለው",
  "ያለርዕስ", "ያለርእስ", "ርዕስ", "ርእስ", "untitled", "notitle",
]);

/** A poem without a real title is shown under its first line. */
export function displayTitle(title: string, body: string): string {
  const key = title.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  if (!UNTITLED.has(key)) return title;
  return graphemes(poemLines(body)[0] ?? title).slice(0, 200).join("") || title;
}

/** "part — part | መድብል", at most 60 characters. The first part gives way first. */
export function pageTitle(main: string, detail?: string | null): string {
  const suffix = ` | ${SITE_NAME}`;
  const room = TITLE_MAX - graphemes(suffix).length;
  if (!detail) return `${truncateWords(main, room)}${suffix}`;
  const shortDetail = truncateWords(detail, 24);
  const mainRoom = room - graphemes(shortDetail).length - 3;
  return `${truncateWords(main, mainRoom)} — ${shortDetail}${suffix}`;
}

const FILLER = "ሙሉውን ግጥም እና ሌሎች የአማርኛ ግጥሞችን በመድብል ላይ በነፃ ማንበብ ይችላሉ።";

/**
 * The poem's opening lines, then the poet. Starts with the first two lines word
 * for word, because that is what people paste into a search engine.
 */
export function poemDescription(body: string, poet?: string | null): string {
  const tail = poet ? ` — ${truncateWords(poet, 40)} · ግጥም በመድብል` : " — ግጥም በመድብል";
  const room = DESCRIPTION_MAX - graphemes(tail).length;
  const lines = poemLines(body);
  let text = lines.slice(0, 2).join(" ");
  for (const line of lines.slice(2)) {
    if (graphemes(text).length >= room) break;
    text = `${text} ${line}`;
  }
  const result = `${truncateWords(text, room)}${tail}`;
  return graphemes(result).length < 70 ? `${result}። ${FILLER}` : result;
}

/** Keeps any description within 160 characters, and out of the too-short range. */
export function clampDescription(text: string): string {
  const filler = "በመድብል የአማርኛ ግጥሞችን ከገጣሚዎቻቸው ጋር በነፃ ያንብቡ፣ በስንኝ ይፈልጉ እና ለወዳጆችዎ ያካፍሉ፤ ይሳተፉ።";
  const clean = text.replace(/\s+/g, " ").trim();
  return truncateWords(
    graphemes(clean).length < 70 ? `${clean} ${filler}`.trim() : clean,
    DESCRIPTION_MAX,
  );
}

/** "«ሀ»፣ «ለ» እና «ሐ»" */
export function quotedList(titles: string[]): string {
  const quoted = titles.map((title) => `«${title}»`);
  if (quoted.length < 2) return quoted.join("");
  return `${quoted.slice(0, -1).join("፣ ")} እና ${quoted.at(-1)}`;
}

/** The longest wording of a poet page's title that fits in 60 characters. */
export function poetTitle(name: string): string {
  const suffix = ` | ${SITE_NAME}`;
  const options = [
    `${name} ግጥሞች — የህይወት ታሪክ እና ስራዎች${suffix}`,
    `${name} ግጥሞች — ታሪክ እና ስራዎች${suffix}`,
    `${name} ግጥሞች${suffix}`,
  ];
  return options.find((title) => graphemes(title).length <= TITLE_MAX) ?? pageTitle(name);
}
