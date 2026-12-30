"use client";

import dynamic from "next/dynamic";
import { StageBox } from "@/components/lula/stage-box";
import type { BucketId } from "@/lib/lula/buckets";
import type { Pattern } from "@/lib/lula/tutor-style";

const WorldScene = dynamic(() => import("./world-scene"), { ssr: false });

/** What an educator teaches, floating in their own colors. Drag it around. */
export function TutorWorld(p: { subject: BucketId; pattern: Pattern; color: string; letters: string }) {
  return <StageBox label="Shapes in this educator's colors. Drag to turn them." scene={WorldScene} with={p} />;
}
