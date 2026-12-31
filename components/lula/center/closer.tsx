"use client";

// Looking closer at something on a museum wall.

import { useEffect, useRef, useState } from "react";
import { ART, type Piece } from "@/lib/lula/art";
import { BEFORE, maker } from "@/lib/lula/museum";
import { MakerMachine } from "@/components/lula/makers/machine";
import type { BucketId } from "@/lib/lula/buckets";
import { award, doneOnce, useLula } from "@/lib/lula/progress";

function Seen({ id, bucket, title }: { title:string; id: string; bucket: BucketId }) {
  const seen = useLula().done.includes(id);
  return (
    <button type="button" className="lula-btn mt-5" disabled={seen} onClick={() => doneOnce(id) && award(bucket, 10, { title, skill: "Discovery" })}>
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

/** `id` is a museum spot: "maker:...", "art:..." or "old:...". */
export function Closer({ id }: { id: string }) {
  const [kind, name] = id.split(":");
  const a = kind === "art" ? ART.find((x) => x.id === name) : undefined;
  const e = kind === "maker" ? maker(name) : undefined;
  if (a)
    return (
      <div key={id}>
        <Knob p={a} />
        <h3 className="mt-2 text-2xl font-extrabold leading-tight">{a.title}</h3>
        <p className="mt-2 text-lg leading-relaxed">{a.story}</p>
        <p className="mt-4 border-t-4 border-[var(--gold)] pt-3 text-lg font-semibold">{a.think}</p>
        <Seen title={a.title} id={`a:${a.id}`} bucket="math" />
      </div>
    );
  const old = kind === "old" ? BEFORE.find((x) => x.id === name) : undefined;
  if (old)
    return (
      <div key={id}>
        <p className="text-lg font-bold text-[var(--gold)]">{old.name}</p>
        <h3 className="mt-1 text-2xl font-extrabold leading-tight">{old.title}</h3>
        <p className="mt-2 text-lg leading-relaxed">{old.story}</p>
        <p className="mt-4 border-t-4 border-[var(--gold)] pt-3 text-lg font-semibold">{old.think}</p>
        <Seen title={old.title} id={`old:${old.id}`} bucket="science" />
      </div>
    );
  if (!e) return null;
  return (
    <div>
      <h3 className="text-2xl font-extrabold leading-tight">{e.title}</h3>
      <p className="mb-4 mt-1 text-lg font-bold leading-snug text-[var(--gold)]">{e.goal}</p>
      <div className="-mx-5">
        <MakerMachine id={e.id} />
      </div>
      <p className="mt-5 text-xl font-extrabold">{e.name}</p>
      <p className="mt-2 text-lg leading-relaxed">{e.story}</p>
      <p className="mt-4 text-lg font-semibold">{e.think}</p>
      <p className="mt-4 text-[var(--soft)]">{e.honest}</p>
    </div>
  );
}
