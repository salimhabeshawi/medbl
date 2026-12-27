// Runs Lighthouse (mobile) on public pages, one at a time so that the pages do
// not slow each other down, and prints a Markdown table.
// The network and processor are really slowed down, not simulated.
// Usage: npm run seo:lighthouse -- <base-url> [path ...]
// Lighthouse is downloaded by npx on first use; it is not a dependency.
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const [base = "http://localhost:3000", ...given] = process.argv.slice(2);
const command = process.env.LIGHTHOUSE_BIN ? [process.env.LIGHTHOUSE_BIN] : ["npx", "-y", "lighthouse@12"];
const CATEGORIES = ["performance", "accessibility", "best-practices", "seo"];

async function defaultPaths() {
  const locations = async (url) => {
    const text = await (await fetch(url)).text();
    return [...text.matchAll(/<loc>([^<]*)<\/loc>/g)].map((match) => new URL(match[1]).pathname);
  };
  const files = await locations(new URL("/sitemap.xml", base));
  const first = async (kind) => {
    const file = files.find((path) => path.includes(kind));
    return file ? (await locations(new URL(file, base))).slice(0, 1) : [];
  };
  return ["/", "/home", "/poems", ...(await first("poems")), ...(await first("poets"))];
}

let failed = false;
console.log("| Page | Performance | Accessibility | Best practices | SEO | LCP | CLS | Blocking time | HTML |");
console.log("|---|---|---|---|---|---|---|---|---|");
for (const path of given.length ? given : await defaultPaths()) {
  const { stdout } = await promisify(execFile)(
    command[0],
    [...command.slice(1), new URL(path, base).href, "--output=json", "--quiet", "--throttling-method=devtools", `--only-categories=${CATEGORIES}`, "--chrome-flags=--headless=new --no-sandbox"],
    { maxBuffer: 64 * 1024 * 1024 },
  );
  const { categories, audits } = JSON.parse(stdout);
  const scores = CATEGORIES.map((id) => Math.round(categories[id].score * 100));
  failed ||= scores[3] < 100 || scores.slice(0, 3).some((score) => score < 90);
  const items = audits["network-requests"]?.details?.items ?? [];
  console.log(`| ${[
    decodeURI(path), ...scores, audits["largest-contentful-paint"].displayValue, audits["cumulative-layout-shift"].displayValue,
    audits["total-blocking-time"].displayValue, `${Math.round((items.find((item) => item.resourceType === "Document")?.transferSize ?? 0) / 1024)} KB`,
  ].join(" | ")} |`);
  const problems = Object.values(audits).filter((audit) =>
    audit.score !== null && audit.score < 0.9 && [categories.seo, categories.accessibility, categories["best-practices"]].some((c) => c.auditRefs.some((ref) => ref.id === audit.id && ref.weight > 0)));
  for (const { id, title } of problems) console.error(`  ${path}: ${id}: ${title}`);
}
process.exitCode = failed ? 1 : 0;
