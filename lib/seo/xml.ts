/** Sitemap, feed, and OpenSearch documents. No "@/" value imports. */
export const SITEMAP_PAGE_SIZE = 5000;
export const SITEMAP_KINDS = ["pages", "poems", "poets", "categories"] as const;
export type SitemapKind = (typeof SITEMAP_KINDS)[number];

const HEADER = '<?xml version="1.0" encoding="UTF-8"?>\n';

export function escapeXml(text: string): string {
  return text
    // Characters XML 1.0 cannot hold at all.
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export type SitemapEntry = { loc: string; lastmod?: string | null };

const entryXml = (tag: "url" | "sitemap") => ({ loc, lastmod }: SitemapEntry) =>
  `<${tag}><loc>${escapeXml(loc)}</loc>${lastmod ? `<lastmod>${new Date(lastmod).toISOString()}</lastmod>` : ""}</${tag}>`;

export function urlsetXml(entries: SitemapEntry[]): string {
  return `${HEADER}<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.map(entryXml("url")).join("\n")}\n</urlset>\n`;
}

export function sitemapIndexXml(entries: SitemapEntry[]): string {
  return `${HEADER}<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.map(entryXml("sitemap")).join("\n")}\n</sitemapindex>\n`;
}

/** "poems-2.xml" -> { kind: "poems", page: 2 } */
export function parseSitemapFile(file: string): { kind: SitemapKind; page: number } | null {
  const match = /^(pages|poems|poets|categories)-([1-9]\d{0,3})\.xml$/.exec(file);
  return match ? { kind: match[1] as SitemapKind, page: Number(match[2]) } : null;
}

export const sitemapPageCount = (total: number, size = SITEMAP_PAGE_SIZE) => Math.ceil(total / size);

export function rssXml(feed: {
  origin: string;
  items: { title: string; url: string; description: string; author: string | null; publishedAt: string; category: string | null }[];
}): string {
  const newest = feed.items.map((item) => new Date(item.publishedAt).getTime()).sort((a, b) => b - a)[0];
  const items = feed.items
    .map(
      (item) =>
        `<item><title>${escapeXml(item.title)}</title><link>${escapeXml(item.url)}</link><guid isPermaLink="true">${escapeXml(item.url)}</guid>` +
        `<pubDate>${new Date(item.publishedAt).toUTCString()}</pubDate>` +
        (item.author ? `<dc:creator>${escapeXml(item.author)}</dc:creator>` : "") +
        (item.category ? `<category>${escapeXml(item.category)}</category>` : "") +
        `<description>${escapeXml(item.description)}</description></item>`,
    )
    .join("\n");
  return (
    `${HEADER}<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/"><channel>` +
    `<title>መድብል — አዳዲስ የአማርኛ ግጥሞች</title><link>${feed.origin}/</link>` +
    `<description>በመድብል (Medbl) የታተሙ አዳዲስ የአማርኛ ግጥሞች።</description><language>am</language>` +
    `<atom:link href="${feed.origin}/feed.xml" rel="self" type="application/rss+xml"/>` +
    (newest ? `<lastBuildDate>${new Date(newest).toUTCString()}</lastBuildDate>` : "") +
    `\n${items}\n</channel></rss>\n`
  );
}

export function openSearchXml(origin: string): string {
  return (
    `${HEADER}<OpenSearchDescription xmlns="http://a9.com/-/spec/opensearch/1.1/">` +
    `<ShortName>መድብል Medbl</ShortName><Description>የአማርኛ ግጥም ፍለጋ</Description>` +
    `<InputEncoding>UTF-8</InputEncoding><Language>am</Language>` +
    `<Image width="16" height="16" type="image/x-icon">${origin}/favicon.ico</Image>` +
    `<Url type="text/html" method="get" template="${origin}/search?q={searchTerms}"/>` +
    `</OpenSearchDescription>\n`
  );
}
