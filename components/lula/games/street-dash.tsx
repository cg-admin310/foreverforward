"use client";

import { Dash } from "./skyline/dash";
import type { GameProps } from "./types";

export default function StreetDash(p: GameProps) {
  return <Dash id="street-dash" {...p} />;
}
