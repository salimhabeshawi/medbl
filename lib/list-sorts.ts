import type { ListSort } from "@/components/list-sort-select";

/** The orders offered on each list. The first one is the default. */
export const POEM_SORTS = [
  "date_desc",
  "date_asc",
  "alphabetical",
  "likes_desc",
  "likes_asc",
] as const satisfies ListSort[];

/** On /favorites the date is the day the reader liked the poem. */
export const FAVORITE_SORTS = [
  "date_desc",
  "date_asc",
  "alphabetical",
] as const satisfies ListSort[];

export const POET_SORTS = [
  "poems_desc",
  "poems_asc",
  "likes_desc",
  "likes_asc",
  "views_desc",
] as const satisfies ListSort[];
