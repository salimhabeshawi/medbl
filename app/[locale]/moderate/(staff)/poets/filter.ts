export const POET_FILTERS = ["all", "paused", "verified", "unverified"] as const;
export type PoetFilter = (typeof POET_FILTERS)[number];

/** The ?show= of the address; anything unknown shows all poets. */
export const poetFilter = (value: string | null): PoetFilter =>
  POET_FILTERS.find((option) => option === value) ?? "all";
