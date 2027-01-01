"use client";

// Somebody played on this device before this kid ever signed in. It could have
// been them, a sibling or a parent, so they say before the points are theirs.

import { takePlay } from "@/lib/lula/progress";
import { SayButton } from "./little/say-button";

export function WasItYou({ points, little }: { points: number; little: boolean }) {
  const n = points.toLocaleString("en-US");
  const line = `Somebody played LULA on this device and earned ${n} points. Was that you?`;
  return (
    <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6 sm:py-20">
      <div className="flex items-start gap-4">
        <h1 className="lula-shout flex-1 text-4xl sm:text-6xl">Did you play before?</h1>
        {little && <SayButton text={line} label="Read this to me" />}
      </div>
      <p className="mt-4 text-xl leading-relaxed">{line}</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <button type="button" className="lula-btn !min-h-14 text-lg" onClick={() => takePlay(true)}>
          Yes, that was me
        </button>
        <button type="button" className="min-h-14 rounded-xl bg-[var(--panel)] px-5 text-lg font-bold hover:bg-[var(--line)]" onClick={() => takePlay(false)}>
          No, start me fresh
        </button>
      </div>
    </div>
  );
}
