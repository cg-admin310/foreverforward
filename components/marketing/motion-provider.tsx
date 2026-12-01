"use client";

import { MotionConfig } from "framer-motion";

/**
 * Honors the visitor's "reduce motion" setting for every framer-motion
 * animation on the marketing site: transforms and layout animations are
 * skipped, opacity fades still run.
 */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
