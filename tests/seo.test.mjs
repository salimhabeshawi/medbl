import assert from "node:assert/strict";
import { test } from "node:test";
import { canonicalHost, canonicalPath, isUnlocalizedPath } from "../lib/canonical-url.ts";
import { ARTICLES, findArticle, publishedArticles } from "../lib/content/articles.ts";
import { breadcrumbLd, collectionLd, organizationLd, personLd, poemLd, serializeJsonLd, webSiteLd } from "../lib/seo/json-ld.ts";
import { clampDescription, displayTitle, pageTitle, poemDescription, poemStanzas, poetTitle, quotedList, truncateWords } from "../lib/seo/text.ts";
import { absoluteUrl, categoryPath, decodeSegment, endingPath, letterPath, pagePath, parsePage, parsePoemNumber, poemPath, poetPath, siteOrigin } from "../lib/seo/urls.ts";
import { escapeXml, parseSitemapFile, rssXml, sitemapIndexXml, sitemapPageCount, urlsetXml } from "../lib/seo/xml.ts";

const ORIGIN = "https://medbl.et";
const length = (text) => [...text].length;

test("titles fit and never cut inside a word", () => {
  assert.equal(pageTitle("የጸሐይ መውጫ", "ሐይሉ"), "የጸሐይ መውጫ — ሐይሉ | መድብል");
  const words = "ይህ በጣም ረጅም ርዕስ ያለው ግጥም ሲሆን በትክክል መታየቱን ለማረጋገጥ የተጻፈ ነው".split(" ");
  const title = pageTitle(words.join(" "), "ሐይሉ ሙከራ");
  assert.ok(length(title) <= 60);
  assert.ok(title.endsWith("— ሐይሉ ሙከራ | መድብል"));
  const kept = title.split("…")[0].split(" ");
  assert.deepEqual(kept, words.slice(0, kept.length));
  assert.ok(length(pageTitle("ሀ".repeat(200), "ለ".repeat(200))) <= 60);
  assert.equal(poetTitle("ሐይሉ"), "ሐይሉ ግጥሞች — የህይወት ታሪክ እና ስራዎች | መድብል");
  for (const name of ["ሐይሉ", "ሀ ".repeat(15), "ሀ ".repeat(60)]) assert.ok(length(poetTitle(name)) <= 60);
});

test("truncation keeps whole words and drops trailing punctuation", () => {
  assert.equal(truncateWords("አንድ ሁለት፣ ሦስት", 9), "አንድ ሁለት…");
  assert.equal(truncateWords("አንድ ሁለት", 7), "አንድ ሁለት");
  assert.equal(truncateWords("  አንድ \n ሁለት ", 20), "አንድ ሁለት");
});

test("a poem's description starts with its first two lines", () => {
  const body = "አንደኛው ስንኝ እዚህ ነው\r\nሁለተኛው ስንኝ ደግሞ ይሄ ነው\n\nሦስተኛው ከዚያ ይቀጥላል";
  const description = poemDescription(body, "ሐይሉ");
  assert.ok(description.startsWith("አንደኛው ስንኝ እዚህ ነው ሁለተኛው ስንኝ ደግሞ ይሄ ነው"));
  assert.ok(description.includes("— ሐይሉ · ግጥም በመድብል"));
  for (const text of [body, "ሀ", "ረጅም ስንኝ ".repeat(80)]) {
    const size = length(poemDescription(text, "ሐይሉ"));
    assert.ok(size >= 70 && size <= 160, String(size));
  }
  assert.ok(length(clampDescription("አጭር")) >= 70);
  assert.ok(length(clampDescription("ቃል ".repeat(100))) <= 160);
});

test("untitled poems use their first line", () => {
  for (const title of ["ርዕስ አልባ", "ርእስ-አልባ", "Untitled", "  "]) {
    assert.equal(displayTitle(title, "\n የመጀመሪያው ስንኝ \nሁለተኛው"), "የመጀመሪያው ስንኝ");
  }
  assert.equal(displayTitle("ርዕስ ያለው", "ስንኝ"), "ርዕስ ያለው");
});

test("stanzas keep every line and split only at blank lines", () => {
  assert.deepEqual(poemStanzas("ሀ\r\nለ\r\n\r\n  \r\nሐ\n"), [["ሀ", "ለ"], ["ሐ"]]);
  assert.deepEqual(poemStanzas("ሀ"), [["ሀ"]]);
});

test("addresses have one form", () => {
  assert.equal(siteOrigin("https://medbl.et//"), ORIGIN);
  assert.equal(siteOrigin(""), ORIGIN);
  assert.equal(absoluteUrl("/", ORIGIN), "https://medbl.et/");
  const path = poemPath({ number: 7, slug: "የጸሐይ-መውጫ" });
  assert.match(path, /^\/poems\/7\/%E1/);
  assert.equal(decodeURI(absoluteUrl(path, ORIGIN)), "https://medbl.et/poems/7/የጸሐይ-መውጫ");
  assert.equal(poetPath("hailu"), "/poets/hailu");
  assert.equal(categoryPath("love"), "/categories/love");
  assert.equal(letterPath("poems", "#"), "/browse/poems/other");
  assert.equal(endingPath("ና"), "/browse/endings/%E1%8A%93");
  assert.equal(pagePath("/poems", 1), "/poems");
  assert.equal(pagePath("/poems", 3), "/poems?page=3");
  assert.equal(decodeSegment("%E1%8D"), "");
  for (const bad of ["0", "07", "1.5", "-1", "9999999999", "x"]) assert.equal(parsePoemNumber(bad), null);
  assert.equal(parsePoemNumber("42"), 42);
  assert.deepEqual([parsePage("3"), parsePage("0"), parsePage(["2", "5"]), parsePage(undefined)], [3, 1, 2, 1]);
});

test("odd forms of an address lead to the right one", () => {
  assert.equal(canonicalPath("/am/poems"), "/poems");
  assert.equal(canonicalPath("/en"), "/");
  assert.equal(canonicalPath("/Poets/Hailu"), "/poets/hailu");
  assert.equal(canonicalPath("/poems/7/%E1%8A%A0"), null);
  assert.equal(canonicalPath("/america"), null);
  assert.ok(!canonicalPath("/am//evil.example")?.startsWith("//"));
  assert.ok(isUnlocalizedPath("/sitemap.xml") && isUnlocalizedPath("/api/me") && !isUnlocalizedPath("/poems"));
});

test("other hosts redirect only when that is switched on", () => {
  const on = { enabled: true, preview: false };
  assert.equal(canonicalHost("www.medbl.et", ORIGIN, on), "medbl.et");
  assert.equal(canonicalHost("medbl.vercel.app", ORIGIN, on), "medbl.et");
  assert.equal(canonicalHost("medbl.et", ORIGIN, on), null);
  assert.equal(canonicalHost("localhost:3000", ORIGIN, on), null);
  assert.equal(canonicalHost("medbl-git-x.vercel.app", ORIGIN, { enabled: true, preview: true }), null);
  assert.equal(canonicalHost("www.medbl.et", ORIGIN, { enabled: false, preview: false }), null);
});

test("structured data cannot break out of its script element", () => {
  const poem = poemLd({
    origin: ORIGIN, url: `${ORIGIN}/poems/1/x`, title: "</script><script>alert(1)</script>", body: "ሀ & ለ\u2028\nሐ",
    author: { name: "ሐይሉ", url: `${ORIGIN}/poets/hailu` }, publishedAt: "2026-01-01", updatedAt: "2026-01-02", keywords: [],
  });
  const text = serializeJsonLd(poem);
  assert.doesNotMatch(text, /[<>&\u2028]/);
  assert.deepEqual(JSON.parse(text), poem);
});

test("structured data says what is known and nothing more", () => {
  const base = { origin: ORIGIN, url: `${ORIGIN}/poems/1/x`, title: "ሀ", body: "ሙሉ ጽሑፍ", publishedAt: "2026-01-01", updatedAt: "2026-01-02", keywords: ["ፍቅር", "Love"] };
  const folk = poemLd({ ...base, author: null });
  assert.equal(folk["@type"], "CreativeWork");
  assert.equal(folk.genre, "poetry");
  assert.equal(folk.text, "ሙሉ ጽሑፍ");
  assert.equal(folk.keywords, "ፍቅር, Love");
  assert.ok(!("author" in folk) && !("interactionStatistic" in folk));
  assert.ok(!("birthDate" in personLd({ url: "u", name: "ሀ", birthYear: null })));
  assert.equal(personLd({ url: "u", name: "ሀ", birthYear: 1950 }).birthDate, "1950");
  assert.ok(!("sameAs" in organizationLd(ORIGIN)));
  assert.equal(webSiteLd(ORIGIN).inLanguage, "am");
  assert.deepEqual(breadcrumbLd([{ name: "ሀ", url: "a" }, { name: "ለ", url: "b" }]).itemListElement.map((item) => item.position), [1, 2]);
  assert.equal(collectionLd({ url: "u", name: "n", items: [{ name: "ሀ", url: "a" }] }).mainEntity.numberOfItems, 1);
});

test("sitemaps are split, escaped, and dated only with real dates", () => {
  assert.equal(sitemapPageCount(0), 0);
  assert.equal(sitemapPageCount(5000), 1);
  assert.equal(sitemapPageCount(5001), 2);
  assert.deepEqual(parseSitemapFile("poems-2.xml"), { kind: "poems", page: 2 });
  for (const bad of ["poems-0.xml", "poems.xml", "users-1.xml", "poems-1.xml.gz"]) assert.equal(parseSitemapFile(bad), null);
  const xml = urlsetXml([{ loc: "https://a/?x=1&y=2" }, { loc: "https://b/", lastmod: "2026-01-02T03:04:05+00:00" }]);
  assert.match(xml, /x=1&amp;y=2<\/loc><\/url>/);
  assert.match(xml, /<lastmod>2026-01-02T03:04:05.000Z<\/lastmod>/);
  assert.match(sitemapIndexXml([{ loc: "https://a/1.xml" }]), /<sitemapindex/);
  assert.equal(escapeXml("<a\u0000 'b'>"), "&lt;a &apos;b&apos;&gt;");
});

test("the feed is dated by its newest poem", () => {
  const item = (publishedAt) => ({ title: "ሀ & ለ", url: "https://a", description: "d", author: null, publishedAt, category: null });
  const xml = rssXml({ origin: ORIGIN, items: [item("2026-01-01T00:00:00Z"), item("2026-02-01T00:00:00Z")] });
  assert.match(xml, /<lastBuildDate>Sun, 01 Feb 2026/);
  assert.match(xml, /<title>ሀ &amp; ለ<\/title>/);
  assert.doesNotMatch(rssXml({ origin: ORIGIN, items: [] }), /lastBuildDate/);
});

test("quoted lists read naturally", () => {
  assert.equal(quotedList([]), "");
  assert.equal(quotedList(["ሀ"]), "«ሀ»");
  assert.equal(quotedList(["ሀ", "ለ", "ሐ"]), "«ሀ»፣ «ለ» እና «ሐ»");
});

test("articles link only to pages that exist, and drafts stay unlisted", () => {
  const known = /^\/(?:home#categories|poems|poets|browse(?:\/most-loved|\/most-viewed)?|search|submit|signup|terms)$/;
  for (const article of ARTICLES) {
    assert.ok(length(article.description) >= 70 && length(article.description) <= 160, article.slug);
    const parts = article.blocks.flatMap((block) => ("p" in block ? block.p : "ul" in block ? block.ul.flat() : []));
    for (const part of parts) {
      if (typeof part === "string") continue;
      const slug = /^\/learn\/(.+)$/.exec(part.href)?.[1];
      assert.ok(slug ? findArticle(slug) : known.test(part.href), part.href);
    }
  }
  assert.ok(publishedArticles().every(({ draft }) => !draft));
});
