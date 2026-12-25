import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { beforeEach, test } from "node:test";
import vm from "node:vm";
import { containsFilter } from "../lib/postgrest.ts";
import { currentEcYear } from "../lib/calendar.ts";
import {
  SAVED_POEMS_KEY,
  parseSavedPoems,
  readSavedPoems,
  refreshSavedPoems,
  removeSavedPoem,
  savePoem,
} from "../lib/saved-poems.ts";

const poem = (id, extra = {}) => ({
  id,
  number: 1,
  title: `title ${id}`,
  body: "line one\nline two",
  poetNameAm: "ገጣሚ",
  attributionStatus: "community",
  ...extra,
});

let store;
let full;
beforeEach(() => {
  store = new Map();
  full = false;
  globalThis.window = Object.assign(new EventTarget(), {
    localStorage: {
      getItem: (key) => store.get(key) ?? null,
      setItem: (key, value) => {
        if (full) throw new DOMException("full", "QuotaExceededError");
        store.set(key, value);
      },
    },
  });
});
const ids = () => readSavedPoems().map((saved) => saved.id);

test("saved poems are newest first and can be removed", () => {
  assert.equal(savePoem(poem("a")), "saved");
  savePoem(poem("b"));
  assert.deepEqual(ids(), ["b", "a"]);
  removeSavedPoem("b");
  assert.deepEqual(ids(), ["a"]);
});

test("saving again updates the copy without moving or repeating it", () => {
  savePoem(poem("a"));
  const { savedAt } = readSavedPoems()[0];
  savePoem(poem("b"));
  savePoem(poem("a", { title: "corrected" }));
  assert.deepEqual(ids(), ["b", "a"]);
  assert.equal(readSavedPoems()[1].title, "corrected");
  assert.equal(readSavedPoems()[1].savedAt, savedAt);
});

test("a full or blocked storage is reported and loses nothing", () => {
  savePoem(poem("a"));
  full = true;
  assert.equal(savePoem(poem("b")), "full");
  assert.deepEqual(ids(), ["a"]);
  globalThis.window.localStorage.getItem = () => {
    throw new DOMException("blocked", "SecurityError");
  };
  assert.deepEqual(ids(), []);
});

test("damaged data is ignored", () => {
  for (const raw of [null, "", "{", "null", "{}", '["x", null, {"id": 1}]']) {
    assert.deepEqual(parseSavedPoems(raw), []);
  }
  store.set(SAVED_POEMS_KEY, JSON.stringify([{ bad: true }, poem("a")]));
  assert.deepEqual(ids(), ["a"]);
});

test("the list keeps its identity until it changes", () => {
  savePoem(poem("a"));
  assert.equal(readSavedPoems(), readSavedPoems());
});

test("refreshing applies corrections and removes taken-down poems only", () => {
  for (const id of ["a", "b", "c"]) savePoem(poem(id));
  const removed = refreshSavedPoems(["a", "b"], [poem("a", { body: "fixed" })]);
  assert.equal(removed, 1);
  assert.deepEqual(ids(), ["c", "a"], "c was not asked about, so it stays");
  assert.equal(readSavedPoems()[1].body, "fixed");
});

test("search text cannot break out of a PostgREST filter", () => {
  assert.equal(containsFilter(["a", "b"], "x"), 'a.ilike."%x%",b.ilike."%x%"');
  assert.equal(containsFilter(["a"], "one, two (three)"), 'a.ilike."%one, two (three)%"');
  assert.equal(containsFilter(["a"], 'q"'), 'a.ilike."%q\\"%"');
  assert.equal(containsFilter(["a"], "50%"), 'a.ilike."%50\\\\%%"');
});

test("the Ethiopian year changes in September", () => {
  assert.equal(currentEcYear(new Date(2026, 8, 10)), 2018);
  assert.equal(currentEcYear(new Date(2026, 8, 11)), 2019);
  assert.equal(currentEcYear(new Date(2026, 11, 25)), 2019);
});

test("the service worker finds page assets on Vercel and in a local build", () => {
  const context = vm.createContext({
    self: { location: { href: "https://x.test/sw.js?v=1" }, addEventListener() {} },
    URL,
  });
  vm.runInContext(readFileSync(new URL("../public/sw.js", import.meta.url), "utf8"), context);
  const html = `<script src="/_next/static/immutable/chunks/a-1_.js"></script>
    <script src="/_next/static/chunks/b.js?dpl=x"></script>
    <link href="/_next/static/immutable/media/c.p.29e.woff2">
    <script>push("[\\"static/chunks/d.js\\",\\"/_next/static/css/e.css\\"]")</script>
    <img src="/images/static.png">`;
  assert.deepEqual([...context.assetsIn(html)].sort(), [
    "/_next/static/chunks/b.js",
    "/_next/static/chunks/d.js",
    "/_next/static/css/e.css",
    "/_next/static/immutable/chunks/a-1_.js",
    "/_next/static/immutable/media/c.p.29e.woff2",
  ]);
});
