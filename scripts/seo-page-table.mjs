// Prints one Markdown row of SEO facts per URL, as a crawler without cookies
// or JavaScript sees it.
// Usage: node scripts/seo-page-table.mjs <base-url> "<label>::<path>[::<text that must be in the HTML>]" ...
const [base, ...pages] = process.argv.slice(2);
const pick = (html, re) => (re.exec(html)?.[1] ?? "").replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
const cell = (text) => String(text || "—").replace(/\|/g, "\\|").replace(/\n/g, " ");

async function timed(url) {
  const times = [];
  let response, html;
  for (let i = 0; i < 4; i += 1) {
    const start = performance.now();
    response = await fetch(url, { redirect: "manual", headers: { "user-agent": "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)" } });
    times.push(performance.now() - start);
    html = await response.text();
  }
  return { response, html, first: times[0], warm: times.slice(1).sort((a, b) => a - b)[1] };
}

console.log("| Page | URL | Status | Title | Description | Canonical | h1 | lang | Robots | JSON-LD | Main text in HTML | TTFB first / warm (ms) |");
console.log("|---|---|---|---|---|---|---|---|---|---|---|---|");
for (const page of pages) {
  const [label, path, text] = page.split("::");
  const { response, html, first, warm } = await timed(new URL(path, base));
  const types = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs)].map((m) => JSON.parse(m[1])["@type"]);
  const robots = [pick(html, /<meta name="robots" content="([^"]*)"/), response.headers.get("x-robots-tag")].filter(Boolean).join("; header: ");
  const status = response.status + (response.headers.get("location") ? ` → ${decodeURI(response.headers.get("location").replace(base, ""))}` : "");
  console.log(`| ${[
    label, `\`${decodeURI(path)}\``, status, cell(pick(html, /<title>([^<]*)<\/title>/)), cell(pick(html, /<meta name="description" content="([^"]*)"/)),
    cell(decodeURI(pick(html, /<link rel="canonical" href="([^"]*)"/))), (html.match(/<h1[\s>]/g) ?? []).length, cell(pick(html, /<html[^>]* lang="([^"]*)"/)),
    cell(robots || "index"), cell(types.join(", ")), text ? (html.includes(text) ? "yes" : "**NO**") : "—", `${first.toFixed(0)} / ${warm.toFixed(0)}`,
  ].join(" | ")} |`);
}
