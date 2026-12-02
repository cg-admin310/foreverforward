"use client";

import { useEffect, useRef } from "react";

/**
 * Moves keyboard and screen-reader focus to the new step when a course player
 * changes step (the old Continue button is gone, so focus would otherwise drop
 * to the top of the page). Not on the first render.
 */
export function useStepFocus(index: number) {
  const ref = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    ref.current?.focus({ preventScroll: true });
  }, [index]);
  return ref;
}

/** Scrolls to the top, smoothly unless the person prefers less motion. */
export function scrollToTop() {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
}
