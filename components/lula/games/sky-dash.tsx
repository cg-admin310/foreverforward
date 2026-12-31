"use client";

import { Dash } from "./skyline/dash";
import type { GameProps } from "./types";

export default function SkyDash(p: GameProps) {
  return <Dash id="sky-dash" {...p} />;
}
