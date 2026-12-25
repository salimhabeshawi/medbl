"use client";

import { useEffect, useRef } from "react";

/** Scrolls a sideways-scrolling nav so its current link is visible. */
export function useActiveInView<T extends HTMLElement>(pathname: string) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const nav = ref.current;
    const link = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!nav || !link) return;
    const offset = link.getBoundingClientRect().left - nav.getBoundingClientRect().left;
    nav.scrollLeft += offset - (nav.clientWidth - link.clientWidth) / 2;
  }, [pathname]);
  return ref;
}
