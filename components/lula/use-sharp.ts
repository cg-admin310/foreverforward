"use client";

// How sharp a 3D scene is drawn. On a phone that can't keep up, it gets a little
// softer so it still moves well, and sharp again when there's room.

import { useCallback, useState } from "react";

export function useSharp(most: number) {
  const [k, setK] = useState(1);
  const soften = useCallback(() => setK((v) => Math.max(0.55, v - 0.2)), []);
  const sharpen = useCallback(() => setK((v) => Math.min(1, v + 0.2)), []);
  const screen = typeof window === "undefined" ? 1 : window.devicePixelRatio;
  return { sharp: Math.max(0.8, Math.min(most, screen) * k), soften, sharpen };
}
