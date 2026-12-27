"use client";

import { useEffect, useRef } from "react";
import { useFormatter } from "next-intl";

const DURATION_MS = 1_800;

/**
 * A number that counts up from zero the first time it is scrolled to. The page
 * is sent with the real number, which stays as it is without JavaScript, under
 * reduced motion, and for screen readers.
 */
export function CountUp({ value, delay = 0 }: { value: number; delay?: number }) {
  const format = useFormatter();
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (
      !element ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      element.getBoundingClientRect().top < window.innerHeight
    ) {
      return;
    }
    const show = (number: number) => {
      element.textContent = format.number(number);
    };
    let frame = 0;
    const finish = () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      show(value);
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        const start = performance.now() + delay;
        const step = (now: number) => {
          const progress = Math.min(1, Math.max(0, (now - start) / DURATION_MS));
          show(Math.round(value * (1 - (1 - progress) ** 4)));
          if (progress < 1) frame = requestAnimationFrame(step);
        };
        frame = requestAnimationFrame(step);
      },
      { rootMargin: "0px 0px -15% 0px" },
    );
    show(0);
    observer.observe(element);
    window.addEventListener("beforeprint", finish);
    return () => {
      window.removeEventListener("beforeprint", finish);
      finish();
    };
  }, [value, delay, format]);

  return (
    <>
      <span className="sr-only">{format.number(value)}</span>
      <span ref={ref} aria-hidden="true">
        {format.number(value)}
      </span>
    </>
  );
}
