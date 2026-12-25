/** Series slots map to the --chart-N tokens, so themes switch without a re-render. */
export type Slot = 1 | 2 | 3 | 4 | 5;

export function slotColor(slot: Slot): string {
  return `var(--chart-${slot})`;
}

/** Second identity cue besides color. Slot 1 is solid. */
export const SLOT_DASH: Record<Slot, string | undefined> = {
  1: undefined,
  2: "7 4",
  3: "2 4",
  4: "10 3 2 3",
  5: "4 2",
};

/** One-hue sequential scale: 0 is almost the surface, 1 is full strength. */
export function sequentialColor(share: number): string {
  const pct = share <= 0 ? 4 : Math.round(12 + 88 * Math.min(share, 1));
  return `color-mix(in oklab, var(--chart-1) ${pct}%, var(--card))`;
}
