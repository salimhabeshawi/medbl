/**
 * A typical card, for lists whose length is known but whose cards were not seen in
 * this visit yet. Lengths only (lib/outline.ts); the count always comes from real data.
 */
const LINE = "መመመመ መመመ መመመመመ መመመ";

export const samplePoem = (index: number) => ({
  id: `sample-${index}`,
  title: "መመመመ መመመ",
  body: Array.from({ length: 5 }, () => LINE).join("\n"),
  category: "መመመ",
  tags: null,
  poem_number: 1,
  slug: "",
  attribution_status: "community",
});

export const samplePoet = { name_am: "መመመ መመመመ", name_en: "" };

export const sampleSubmission = {
  title: "መመመመ መመመ",
  body: Array.from({ length: 8 }, () => LINE).join("\n"),
  source: "መመመመ መመመ",
  categoryId: null,
  tags: null,
  poetId: "sample",
  poetName: "መመመ መመመመ",
  proposal: null,
  matches: [],
  similarPoems: [],
  createdAt: "2026-01-01T00:00:00Z",
  submitter: { id: "sample", banned: false, poems: 1 },
};

export const sampleReport = {
  poemTitle: "መመመመ መመመ",
  poemId: "sample",
  poemStatus: "community",
  formerStatus: null,
  reason: LINE,
  createdAt: "2026-01-01T00:00:00Z",
  submitter: { id: "sample", banned: false, poems: 1 },
};
