/** How a text relates to another one. "part": inside a longer one. "longer": contains it. */
export type RepeatKind = "same" | "part" | "longer" | "overlap" | "similar";

/** A published poem that looks like the one being submitted. */
export type PublishedRepeat = {
  poem_number: number;
  slug: string;
  title: string;
  poet_name_am: string;
  kind: RepeatKind;
  percent: number;
};

/** What a moderator sees: also waiting, rejected, and removed texts. */
export type RepeatMatch = {
  source: "poem" | "submission" | "removed";
  id: string;
  kind: RepeatKind;
  percent: number;
  poem_number: number | null;
  slug: string | null;
  title: string | null;
  poet_name_am: string | null;
  disputed: boolean;
  /** Why it was rejected or removed. */
  reason: string | null;
  happened_at: string;
};

export type RepeatPoem = {
  id: string;
  number: number;
  slug: string;
  title: string;
  poet: string;
  views: number;
  likes: number;
};

export type RepeatPair = {
  older: RepeatPoem;
  newer: RepeatPoem;
  /** Seen from the newer poem. */
  kind: RepeatKind;
  percent: number;
  total_count: number;
};

export type ComparedLine = { side: "new" | "old"; line_number: number; line: string; shared: boolean };

/** Stored as the reason when a submission repeats a published poem; the page translates it. */
export const REPEAT_REASON = "repeat";
