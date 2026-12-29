import assert from "node:assert/strict";
import test from "node:test";
import { blankText, cardOutline, countOnPage, outlineOf } from "../lib/outline.ts";

test("an outline keeps the shape of a text and none of its words", () => {
  const poem = "ሰላም ለኪ፣ እናቴ\nHello 2024!\n\nዳግም";
  const outline = blankText(poem);
  assert.equal(outline.length, poem.length);
  assert.deepEqual(
    outline.split("\n").map((line) => line.length),
    poem.split("\n").map((line) => line.length),
  );
  for (const word of ["ሰላም", "እናቴ", "Hello", "2024", "ዳግም"]) assert.ok(!outline.includes(word));
  assert.match(outline, /\p{L}/u);
});

test("ids, addresses, dates, and states decide how a card is drawn, so they stay", () => {
  const card = {
    id: "a1",
    poem: { slug: "ፍቅር", poem_number: 7, title: "ፍቅር", attribution_status: "disputed" },
    created_at: "2026-01-01T00:00:00Z",
    tags: ["ፍቅር", "ሀገር"],
    poet: null,
  };
  const outline = outlineOf(card);
  assert.equal(outline.poem.slug, "ፍቅር");
  assert.equal(outline.poem.poem_number, 7);
  assert.equal(outline.poem.attribution_status, "disputed");
  assert.equal(outline.created_at, card.created_at);
  assert.equal(outline.poet, null);
  assert.notEqual(outline.poem.title, "ፍቅር");
  assert.equal(new Set(outline.tags).size, 2, "lists are used as React keys");
});

test("a card outline carries only the lines a card can show", () => {
  const body = Array.from({ length: 40 }, (_, i) => `መስመር ${i}`).join("\n");
  assert.equal(cardOutline({ poem: { title: "ሀ", body } }).poem.body.split("\n").length, 5);
});

test("a page never announces more entries than it will show", () => {
  assert.equal(countOnPage(3, 12, 1), 3);
  assert.equal(countOnPage(30, 12, 1), 12);
  assert.equal(countOnPage(30, 12, 3), 6);
  assert.equal(countOnPage(30, 12, 4), 0);
});
