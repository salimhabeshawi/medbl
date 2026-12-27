// Checks the public site the way a search engine sees it: no cookies and no
// JavaScript. Exits with an error when a rule is broken.
// Usage: npm run seo:audit -- [base-url] [--limit=60]
//   base-url  the site to check (default http://localhost:3000)
//   --limit   how many pages of each kind to open (default 60)
// With NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY set,
// poem pages are compared with the published text in that database.
const args = process.argv.slice(2);
const base = new URL(args.find((arg) => !arg.startsWith("--")) ?? "http://localhost:3000").origin;
const limit = Number(args.find((arg) => arg.startsWith("--limit="))?.slice(8) ?? 60);
const USER_AGENT = "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)";
const ALLOWED_TYPES = new Set(["Organization", "WebSite", "CreativeWork", "Person", "CollectionPage", "BreadcrumbList", "Article"]);
const REQUIRED = {
  Organization: ["name", "url", "logo"],
  WebSite: ["name", "url", "inLanguage"],
  CreativeWork: ["name", "text", "inLanguage", "datePublished", "url", "genre"],
  Person: ["name", "url"],
  CollectionPage: ["name", "url", "mainEntity"],
  BreadcrumbList: ["itemListElement"],
  Article: ["headline", "url"],
};
const PRIVATE = ["/favorites", "/profile", "/my-submissions", "/submit", "/login", "/signup", "/forgot-password", "/moderate"];

const problems = [];
const fail = (page, message) => problems.push(`${readable(page)}: ${message}`);
const readable = (url) => {
  try {
    return decodeURI(url);
  } catch {
    return url;
  }
};
const chars = (text) => [...text].length;
const entities = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0" };
const decode = (text) =>
  text.replace(/&(?:#x([0-9a-f]+)|#(\d+)|(\w+));/gi, (all, hex, number, name) =>
    hex ? String.fromCodePoint(parseInt(hex, 16)) : number ? String.fromCodePoint(Number(number)) : entities[name] ?? all);
const textOf = (html) => decode(html.replace(/<br\s*\/?>/g, "\n").replace(/<[^>]+>/g, ""));

/** The site may be served from another host than its canonical one, as in tests. */
let site = base;
const local = (url) => url.replace(site, base);

async function get(url, options) {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await fetch(url, { redirect: "manual", headers: { "user-agent": USER_AGENT }, signal: AbortSignal.timeout(20_000), ...options });
    } catch (error) {
      if (attempt === 1) throw new Error(`${readable(url)} could not be reached: ${error.message}`);
    }
  }
}

async function inParallel(items, work, size = 8) {
  const queue = [...items];
  await Promise.all(Array.from({ length: size }, async () => {
    for (let item = queue.shift(); item !== undefined; item = queue.shift()) await work(item);
  }));
}

const attribute = (tag, name) => {
  const match = new RegExp(`\\s${name}="([^"]*)"`).exec(tag);
  return match ? decode(match[1]) : null;
};
function read(html) {
  const tags = (pattern) => html.match(pattern) ?? [];
  const metas = tags(/<meta [^>]*>/g);
  const meta = (key) => {
    const tag = metas.find((m) => attribute(m, "name") === key || attribute(m, "property") === key);
    return tag ? attribute(tag, "content") : null;
  };
  return {
    lang: attribute(/<html[^>]*>/.exec(html)?.[0] ?? "", "lang"),
    title: decode(/<title>([^<]*)<\/title>/.exec(html)?.[1] ?? ""),
    canonicals: tags(/<link [^>]*rel="canonical"[^>]*>/g).map((tag) => attribute(tag, "href")),
    h1: tags(/<h1[\s>]/g).length,
    links: tags(/<a [^>]*>/g).map((tag) => attribute(tag, "href")).filter(Boolean),
    resources: [...tags(/<(?:img|script|iframe|source|link) [^>]*>/g)].flatMap((tag) => [attribute(tag, "src"), attribute(tag, "href")]).filter(Boolean),
    jsonLd: [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((match) => match[1]),
    meta,
  };
}

const locations = (xml) => [...xml.matchAll(/<loc>([^<]*)<\/loc>/g)].map((match) => decode(match[1]));
async function sitemapUrls() {
  const index = await (await get(`${base}/sitemap.xml`)).text();
  const files = locations(index);
  if (!files.length) throw new Error("/sitemap.xml lists no files");
  site = new URL(files[0]).origin;
  const urls = [];
  for (const file of files) {
    const response = await get(local(file));
    const entries = locations(await response.text());
    if (response.status !== 200) fail(file, `status ${response.status}`);
    if (entries.length === 0) fail(file, "is empty");
    if (entries.length > 10_000) fail(file, `has ${entries.length} addresses`);
    urls.push(...entries);
  }
  if (new Set(urls).size !== urls.length) fail("/sitemap.xml", "lists an address twice");
  return urls;
}

async function storedPoem(number) {
  const { NEXT_PUBLIC_SUPABASE_URL: api, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: key } = process.env;
  if (!api || !key) return null;
  const response = await get(`${api}/rest/v1/poems?select=body&poem_number=eq.${number}`, { headers: { apikey: key } });
  if (!response.ok) throw new Error(`the database answered ${response.status}`);
  return (await response.json())[0]?.body ?? null;
}

const titles = new Map();
const descriptions = new Map();
const internalLinks = new Set();
const images = new Set();
let comparedWithDatabase = 0;

function checkUnique(seen, value, url, what) {
  if (seen.has(value)) fail(url, `has the same ${what} as ${readable(seen.get(value))}`);
  else seen.set(value, url);
}

async function checkPage(url) {
  const response = await get(local(url));
  if (response.status !== 200) return fail(url, `is in the sitemap but answers ${response.status}`);
  const html = await response.text();
  const page = read(html);
  const path = new URL(url).pathname;

  if (page.lang !== "am") fail(url, `lang is "${page.lang}"`);
  if (page.h1 !== 1) fail(url, `has ${page.h1} h1 elements`);
  if (!page.title) fail(url, "has no title");
  else {
    if (chars(page.title) > 65) fail(url, `title has ${chars(page.title)} characters`);
    checkUnique(titles, page.title, url, "title");
  }
  const description = page.meta("description") ?? "";
  if (chars(description) < 70 || chars(description) > 170) fail(url, `description has ${chars(description)} characters`);
  if (description) checkUnique(descriptions, description, url, "description");
  if (page.canonicals.length !== 1 || page.canonicals[0] !== url) {
    // The home address may be written with or without its slash.
    if (`${page.canonicals[0]}/` !== url) fail(url, `canonical is ${page.canonicals.join(", ") || "missing"}`);
  }
  const robots = `${page.meta("robots") ?? ""} ${response.headers.get("x-robots-tag") ?? ""}`;
  if (/noindex/.test(robots)) fail(url, "is in the sitemap but has noindex");

  for (const name of ["og:title", "og:description", "og:image", "og:url", "og:locale", "twitter:card"]) {
    if (!page.meta(name)) fail(url, `has no ${name}`);
  }
  if (page.meta("og:image")) images.add(page.meta("og:image"));
  if (base.startsWith("https:")) {
    for (const resource of page.resources) if (resource.startsWith("http:")) fail(url, `loads ${resource} without https`);
  }
  for (const link of page.links) {
    const target = new URL(link, url);
    if (target.origin === site && !target.pathname.startsWith("/api/")) internalLinks.add(target.origin + target.pathname + target.search);
  }

  const data = new Map();
  for (const raw of page.jsonLd) {
    try {
      const item = JSON.parse(raw);
      data.set(item["@type"], item);
      if (!ALLOWED_TYPES.has(item["@type"])) fail(url, `has structured data of type ${item["@type"]}`);
      for (const field of REQUIRED[item["@type"]] ?? []) if (!item[field]) fail(url, `${item["@type"]} has no ${field}`);
    } catch {
      fail(url, "has structured data that is not JSON");
    }
  }
  for (const type of ["Organization", "WebSite"]) if (!data.has(type)) fail(url, `has no ${type} data`);

  const kind = /^\/(poems|poets|categories)\/./.exec(path)?.[1];
  if (kind && !data.has("BreadcrumbList")) fail(url, "has no BreadcrumbList data");
  if (kind === "poets" || kind === "categories") {
    if (!data.has("CollectionPage")) fail(url, "has no CollectionPage data");
  }
  if (kind === "poems") {
    const work = data.get("CreativeWork");
    if (!work) return fail(url, "has no CreativeWork data");
    const stored = await storedPoem(path.split("/")[2]);
    if (stored !== null) comparedWithDatabase += 1;
    const clean = (text) => text.split("\n").map((line) => line.trim()).filter(Boolean).join("\n");
    const expected = clean(stored ?? work.text ?? "");
    const shown = clean([...html.matchAll(/<p [^>]*id="stanza-\d+"[^>]*>([\s\S]*?)<\/p>/g)].map((match) => textOf(match[1])).join("\n"));
    if (!expected || shown !== expected) fail(url, "the poem in the HTML differs from the published text");
    if (clean(work.text ?? "") !== expected) fail(url, "the poem in the structured data differs from the published text");
  }
}

/** Follows at most one redirect, the most a link on the site may need. */
async function checkLink(url) {
  const response = await get(local(url));
  await response.body?.cancel();
  if (response.status >= 300 && response.status < 400) {
    const next = new URL(response.headers.get("location"), local(url)).href;
    if (/\/login(\?|$)/.test(next)) return;
    const second = await get(local(next));
    await second.body?.cancel();
    if (second.status !== 200) fail(url, `is linked and leads through a redirect to status ${second.status}`);
  } else if (response.status !== 200) fail(url, `is linked but answers ${response.status}`);
}

async function checkRules() {
  const robots = await get(`${base}/robots.txt`);
  const rules = await robots.text();
  if (robots.status !== 200 || !rules.includes(`Sitemap: ${site}/sitemap.xml`)) fail("/robots.txt", "does not name the sitemap");
  if (/Disallow: \/(_next|\s*$)/m.test(rules)) fail("/robots.txt", "blocks the site or its scripts");

  for (const path of PRIVATE) {
    const response = await get(base + path);
    const page = read(await response.text());
    if (!/noindex/.test(`${page.meta("robots")} ${response.headers.get("x-robots-tag")}`)) fail(path, "can be indexed");
  }
  for (const [path, canonical] of [["/search?q=ግጥም", "/search"], ["/poems?sort=likes_desc", "/poems"], ["/poets?sort=likes_desc", "/poets"]]) {
    const page = read(await (await get(base + path)).text());
    if (!/noindex, follow/.test(page.meta("robots") ?? "")) fail(path, "is not noindex, follow");
    if (page.canonicals[0] !== site + canonical) fail(path, `canonical is ${page.canonicals[0]}`);
  }
  for (const path of ["/poems/999999999/none", "/poets/no-such-poet-here", "/categories/no-such-category", "/no-such-page"]) {
    const { status } = await get(base + path);
    if (status !== 404) fail(path, `answers ${status} instead of 404`);
  }
  for (const [path, type] of [["/feed.xml", "rss"], ["/opensearch.xml", "opensearch"]]) {
    const response = await get(base + path);
    if (response.status !== 200 || !response.headers.get("content-type")?.includes(type)) fail(path, "is not served correctly");
  }
}

/** Wrong and old addresses must reach the right one in a single step. */
async function checkRedirects(urls) {
  const poem = urls.find((url) => new URL(url).pathname.startsWith("/poems/"));
  if (!poem) return;
  const [, , number] = new URL(poem).pathname.split("/");
  for (const path of [`/poems/${number}`, `/poems/${number}/wrong-address`]) {
    const response = await get(base + path);
    const target = new URL(response.headers.get("location") ?? "/", base).href;
    if (response.status !== 308 || target !== local(poem)) fail(path, `answers ${response.status} → ${readable(target)}`);
  }
}

const start = Date.now();
try {
  const urls = await sitemapUrls();
  const groups = Object.groupBy(urls, (url) => /^\/(poems|poets|categories)\/./.exec(new URL(url).pathname)?.[1] ?? "pages");
  // Spread the sample over the whole list, not only the newest entries.
  const sample = Object.values(groups).flatMap((group) => {
    const step = Math.max(1, group.length / limit);
    return Array.from({ length: Math.min(group.length, limit) }, (_, index) => group[Math.floor(index * step)]);
  });
  await inParallel(sample, checkPage);
  const checked = new Set(sample);
  const links = [...internalLinks].filter((url) => !checked.has(url)).slice(0, limit * 5);
  await Promise.all([
    inParallel(links, checkLink, 6),
    inParallel([...images].slice(0, limit), async (url) => {
      const response = await get(local(url));
      await response.body?.cancel();
      if (response.status !== 200 || !response.headers.get("content-type")?.startsWith("image/")) fail(url, `share image answers ${response.status}`);
    }, 3),
    checkRules(),
    checkRedirects(urls),
  ]);
  console.log(
    `${base}: ${urls.length} addresses in the sitemaps, ${sample.length} pages, ${links.length} other links, and ${Math.min(images.size, limit)} share images checked in ${((Date.now() - start) / 1000).toFixed(1)} s.` +
      (comparedWithDatabase ? ` ${comparedWithDatabase} poems compared with the database.` : ""),
  );
} catch (error) {
  problems.push(error.message);
}
if (problems.length) {
  console.error(`\n${problems.length} problem(s):\n${problems.map((problem) => `- ${problem}`).join("\n")}`);
  process.exitCode = 1;
} else console.log("No problems found.");
