"use client";

import { useEffect, useRef } from "react";

/** Brings the top of a step back on screen when the step changes, so a question never opens under the bar. */
export function useTop<T extends HTMLElement>(step: unknown) {
  const ref = useRef<T>(null);
  const was = useRef(step);
  useEffect(() => {
    if (was.current === step) return;
    was.current = step;
    if (ref.current && ref.current.getBoundingClientRect().top < 0) ref.current.scrollIntoView({ block: "start" });
  }, [step]);
  return ref;
}
