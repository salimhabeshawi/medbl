"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { T } from "@/components/i18n/localized";

// The server has no layout to measure.
const useBrowserLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * Moves every card up to the one above it in its column. Cards keep their column, so
 * the order still reads from left to right. Without JavaScript the rows stay even.
 */
function closeGaps(grid: HTMLElement) {
  const cards = [...grid.children].filter(
    (child): child is HTMLElement => child instanceof HTMLElement && !child.classList.contains("sr-only"),
  );
  const style = getComputedStyle(grid);
  const columns = style.gridTemplateColumns.split(" ").length;
  const gap = parseFloat(style.rowGap) || 0;
  // Heights first and writes after, so the browser lays the page out only once.
  const heights = cards.map((card) => card.getBoundingClientRect().height);
  const bottoms = new Array<number>(columns).fill(0);
  let rowTop = 0;
  for (let start = 0; start < cards.length; start += columns) {
    const row = heights.slice(start, start + columns);
    row.forEach((height, column) => {
      const lift = columns > 1 ? rowTop - bottoms[column] : 0;
      // A transform moves the card without shifting anything else on the page.
      cards[start + column].style.transform = lift > 0.5 ? `translateY(${-lift}px)` : "";
      bottoms[column] += height + gap;
    });
    rowTop += Math.max(...row) + gap;
  }
  const saved = rowTop - Math.max(0, ...bottoms);
  grid.style.marginBottom = columns > 1 && saved > 0.5 ? `${-saved}px` : "";
}

/** The grid of poem or poet cards, each as tall as its text. `title` names it for screen readers. */
export function CardGrid({ title, children }: { title?: "poems" | "poets"; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  // After every render, because the cards may be other ones.
  useBrowserLayoutEffect(() => {
    const grid = ref.current;
    if (!grid) return;
    closeGaps(grid);
    // Also when the window, the font, or a card's own content changes.
    const observer = new ResizeObserver(() => closeGaps(grid));
    observer.observe(grid);
    for (const card of grid.children) observer.observe(card);
    return () => observer.disconnect();
  });

  return (
    <div ref={ref} data-card-grid className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {title ? <h2 className="sr-only"><T ns="SearchPage" k={title} /></h2> : null}
      {children}
    </div>
  );
}
