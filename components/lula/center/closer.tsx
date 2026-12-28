"use client";

// Looking closer at something on a museum wall.

import { useEffect, useRef, useState } from "react";
import { ART, type Piece } from "@/lib/lula/art";
import { EXHIBITS } from "@/lib/lula/museum";
import type { BucketId } from "@/lib/lula/buckets";
import { award, doneOnce, useLula } from "@/lib/lula/progress";

function Seen({ id, bucket }: { id: string; bucket: BucketId }) {
  const seen = useLula().done.includes(id);
  return (
    <button type="button" className="lula-btn mt-5" disabled={seen} onClick={() => doneOnce(id) && award(bucket, 10)}>
      {seen ? "You read this one" : "I read it, +10"}
    </button>
  );
}
function Knob({ p }: { p: Piece }) {
  const { min, max, step, start, name } = p.knob;
  const [k, setK] = useState(start);
  const box = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const id = requestAnimationFrame(() => p.draw(box.current!.getContext("2d")!, 720, k));
    return () => cancelAnimationFrame(id);
  }, [p, k]);
  return (
    <>
      <canvas ref={box} width={720} height={720} role="img" aria-label={p.title} className="aspect-square w-full rounded-xl" />
      <label className="mt-3 block font-bold">
        <span className="flex justify-between">
          {name} <span className="tabular-nums text-[var(--gold)]">{+k.toFixed(1)}</span>
        </span>
        <input type="range" min={min} max={max} step={step} value={k} onChange={(e) => setK(Number(e.target.value))} className="mt-1 h-11 w-full accent-[#FFC93C]" />
      </label>
    </>
  );
}

/** `id` is a museum spot: "maker:..." or "art:...". */
export function Closer({ id }: { id: string }) {
  const [kind, name] = id.split(":");
  const a = kind === "art" ? ART.find((x) => x.id === name) : undefined;
  const e = kind === "maker" ? EXHIBITS.find((x) => x.id === name) : undefined;
  if (a)
    return (
      <div key={id}>
        <Knob p={a} />
        <h3 className="mt-2 text-2xl font-extrabold leading-tight">{a.title}</h3>
        <p className="mt-2 text-lg leading-relaxed">{a.story}</p>
        <p className="mt-4 border-t-4 border-[var(--gold)] pt-3 text-lg font-semibold">{a.think}</p>
        <Seen id={`a:${a.id}`} bucket="math" />
      </div>
    );
  if (!e) return null;
  return (
    <div>
      <div className="flex aspect-[4/3] items-center justify-center rounded-xl p-5" style={{ background: e.color }}>
        {e.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={e.image} alt="" className="max-h-full max-w-full object-contain" />
        ) : (
          <span className="lula-shout text-7xl text-[var(--ink)]">{e.year}</span>
        )}
      </div>
      <p className="mt-4 font-semibold text-[var(--soft)]">{e.name}</p>
      <h3 className="text-2xl font-extrabold leading-tight">{e.title}</h3>
      <p className="mt-3 text-lg leading-relaxed">{e.story}</p>
      <p className="mt-4 border-t-4 pt-3 text-lg font-semibold" style={{ borderColor: e.color }}>
        {e.think}
      </p>
      <Seen id={`g:${e.id}`} bucket="words" />
    </div>
  );
}
