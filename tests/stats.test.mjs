import test from "node:test";
import assert from "node:assert/strict";
import { buildTimeChart, nearestIndex } from "../lib/stats/chart-math.ts";
import { toCsv } from "../lib/stats/csv.ts";
import { bucketLabel, bucketTick, weekdayName } from "../lib/stats/format.ts";
import { buildInsights, categoryInsight, moverInsights, queueInsight } from "../lib/stats/insights.ts";
import {
  addDays,
  bucketStart,
  countBuckets,
  parseStatsRange,
  previousRange,
  rpcRange,
  statsQuery,
  todayInAddis,
  withGranularity,
} from "../lib/stats/range.ts";

const context = { today: "2026-12-25", firstDay: "2024-02-29" };
const parse = (params) => parseStatsRange(params, context);

test("days are Addis Ababa days", () => {
  assert.equal(todayInAddis(new Date("2026-12-24T20:59:59Z")), "2026-12-24");
  assert.equal(todayInAddis(new Date("2026-12-24T21:00:00Z")), "2026-12-25");
});

test("buckets start on Mondays, month starts, and year starts", () => {
  assert.equal(bucketStart("2026-12-27", "week"), "2026-12-21"); // Sunday
  assert.equal(bucketStart("2026-12-21", "week"), "2026-12-21"); // Monday
  assert.equal(bucketStart("2026-12-25", "month"), "2026-12-01");
  assert.equal(bucketStart("2026-12-25", "year"), "2026-01-01");
  assert.equal(addDays("2024-02-28", 2), "2024-03-01");
  assert.equal(countBuckets("2025-12-31", "2026-01-01", "year"), 2);
  assert.equal(countBuckets("2025-11-30", "2026-01-01", "month"), 3);
});

test("each granularity has its own default range", () => {
  const spans = Object.fromEntries(
    ["day", "week", "month", "year"].map((g) => {
      const r = parse({ g });
      return [g, [r.preset, r.from, countBuckets(r.from, r.to, g)]];
    }),
  );
  assert.deepEqual(spans, {
    day: ["30d", "2026-11-26", 30],
    week: ["12w", "2026-10-05", 12],
    month: ["12m", "2026-01-01", 12],
    year: ["all", "2024-01-01", 3],
  });
});

test("invalid URL values fall back to the last 30 days", () => {
  const fallback = parse({});
  for (const params of [
    { g: "hour" },
    { preset: "9d" },
    { g: ["day", "week"], preset: ["x"] },
    { preset: "custom" },
    { preset: "custom", from: "2026-02-30", to: "2026-03-01" },
    { preset: "custom", from: "2026-03-02", to: "2026-03-01" },
    { preset: "custom", from: "2026-12-01", to: "2027-01-01" },
    { preset: "custom", from: "2024-01-01", to: "2026-01-01" }, // over 400 days
    { preset: "all" }, // over 400 days
  ]) {
    assert.deepEqual(parse(params), fallback, JSON.stringify(params));
  }
});

test("a range survives a round trip through the URL", () => {
  const range = parse({ g: "week", preset: "custom", from: "2026-01-07", to: "2026-05-02", compare: "0" });
  assert.equal(range.from, "2026-01-07");
  assert.deepEqual(parse(Object.fromEntries(new URLSearchParams(statsQuery(range)))), range);
});

test("changing granularity keeps a custom range only while it fits", () => {
  const custom = parse({ g: "month", preset: "custom", from: "2025-01-01", to: "2026-12-01" });
  assert.equal(withGranularity(custom, "week", context).from, "2025-01-01");
  assert.equal(withGranularity(custom, "day", context).preset, "30d");
});

test("RPC ranges are half-open and the previous period is equally long", () => {
  assert.deepEqual(rpcRange({ from: "2026-12-01", to: "2026-12-31" }), {
    p_from: "2026-12-01T00:00:00+03:00",
    p_to: "2027-01-01T00:00:00+03:00",
  });
  assert.deepEqual(previousRange({ from: "2026-12-08", to: "2026-12-14" }), { from: "2026-12-01", to: "2026-12-07" });
});

test("CSV cells are quoted and cannot run as formulas", () => {
  const csv = toCsv(
    [{ key: "a", label: "Title" }, { key: "b", label: "=Value" }],
    [
      { a: '=HYPERLINK("x")', b: -5 },
      { a: "@cmd", b: null },
      { a: "+1", b: 1.5 },
      { a: "-x", b: 0 },
      { a: "ፍቅር, ሰላም\nline", b: 2 },
    ],
  );
  assert.equal(
    csv,
    ["Title,'=Value", `"'=HYPERLINK(""x"")",-5`, "'@cmd,", "'+1,1.5", "'-x,0", '"ፍቅር, ሰላም\nline",2'].join("\r\n"),
  );
});

test("labels are Gregorian in both languages", () => {
  assert.equal(bucketLabel("2026-12-25", "day", "en"), "Dec 25, 2026");
  assert.match(bucketLabel("2026-12-25", "day", "am"), /25.*2026/);
  assert.equal(bucketTick("2026-01-01", "year", "am"), "2026");
  assert.equal(weekdayName(1, "en", "long"), "Monday");
  assert.equal(weekdayName(7, "en", "short"), "Sun");
});

const box = { width: 400, height: 200, top: 10, right: 10, bottom: 20, left: 40 };
const rows = (n) => Array.from({ length: n }, (_, i) => ({ bucket: `d${i}`, a: i, b: i % 2 }));

test("charts have finite geometry for empty, single, zero, and many points", () => {
  for (const kind of ["line", "area", "stacked"]) {
    for (const data of [[], rows(1), rows(400), [{ bucket: "x", a: 0, b: 0 }]]) {
      const chart = buildTimeChart(data, ["a", "b"], kind, box);
      assert.equal(chart.xs.length, data.length);
      assert.ok(!JSON.stringify(chart).includes("NaN") && chart.xs.every(Number.isFinite));
      assert.ok(chart.xs.every((x) => x >= 40 && x <= 390));
    }
  }
});

test("stacked bars sit on the baseline, leave a gap, and round only the top", () => {
  const { bars, baseline } = buildTimeChart([{ bucket: "x", a: 5, b: 5 }], ["a", "b"], "stacked", box);
  assert.equal(bars.length, 2);
  assert.ok(bars.every((bar) => bar.width <= 24));
  assert.equal(bars[0].y + bars[0].height, baseline);
  assert.equal(Math.round(bars[0].y - (bars[1].y + bars[1].height)), 2);
  assert.deepEqual(bars.map((bar) => bar.top), [false, true]);
});

test("ticks thin out and counts use whole numbers", () => {
  assert.ok(buildTimeChart(rows(400), ["a"], "line", box).xTickIndexes.length <= 6);
  const small = buildTimeChart([{ bucket: "x", b: 1 }], ["b"], "line", box);
  assert.ok(small.yTicks.every((tick) => Number.isInteger(tick.value)));
  assert.equal(nearestIndex([0, 10, 20], 14), 1);
});

const kpi = (metric, current_value, previous_value) => ({
  metric,
  current_value,
  previous_value,
  delta_pct: previous_value ? (100 * (current_value - previous_value)) / previous_value : null,
});

test("movers ignore small bases, small changes, and missing history", () => {
  assert.deepEqual(
    moverInsights([kpi("views", 150, 100), kpi("shares", 4, 1), kpi("favorites", 105, 100), kpi("new_users", 5, 10), kpi("submissions", 9, 0)]),
    [
      { key: "moverUp", metric: "views", pct: 50 },
      { key: "moverDown", metric: "new_users", pct: 50 },
    ],
  );
});

test("category and queue insights", () => {
  const row = (en, views) => ({ category_name_am: null, category_name_en: en, poems: 0, favorites: 0, views });
  assert.equal(categoryInsight([row("A", 20), row("B", 90)], [row("A", 10), row("B", 80)]).nameEn, "A");
  assert.equal(categoryInsight([row("A", 20)], []), null);
  assert.equal(queueInsight({ pending: 3, ages: { under_1d: 1, d1_3: 0, d3_7: 0, over_7d: 2 } }).key, "slowQueue");
  assert.equal(queueInsight({ pending: 0, ages: { under_1d: 0, d1_3: 0, d3_7: 0, over_7d: 0 } }).key, "queueClear");
});

test("an empty database still produces sentences", () => {
  const insights = buildInsights({
    kpis: [],
    activity: [],
    categories: [],
    previousCategories: [],
    heatmap: [],
    moderation: { pending: 0, ages: { under_1d: 0, d1_3: 0, d3_7: 0, over_7d: 0 } },
    granularity: "day",
    compare: true,
  });
  assert.deepEqual(insights, [{ key: "queueClear" }, { key: "newUsers", count: 0 }]);
});
