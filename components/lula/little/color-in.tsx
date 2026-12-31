"use client";
import { CheckWork } from "./check-work";

// A coloring page: pick a color, tap a shape. Or print it and use crayons.

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Printer } from "lucide-react";
import { COLORS, COLORING, colorArt, type Coloring } from "@/lib/lula/little/activities";
import { say } from "@/lib/lula/little/say";
import { sfx } from "@/lib/lula/sound";
import { cn } from "@/lib/utils";
import { LittlesMark } from "../logos";

const LINE = 150;

/** How wide a gap in a line still counts as closed, so a face doesn't spill into a jacket. */
const GAP = 5;

/** Which spots are too near a line to spread through. */
function nearLines(lines: Uint8Array, w: number, h: number) {
  const across = new Uint8Array(w * h);
  const near = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (lines[y * w + x] < LINE) across.fill(1, y * w + Math.max(0, x - GAP), y * w + Math.min(w, x + GAP + 1));
  for (let p = 0; p < w * h; p++) if (across[p]) for (let q = p - GAP * w; q <= p + GAP * w; q += w) if (q >= 0 && q < w * h) near[q] = 1;
  return near;
}

/** Fills everything the line around it closes off. */
function pour(d: ImageData, lines: Uint8Array, near: Uint8Array, x: number, y: number, hex: string) {
  const { width: w, height: h, data } = d;
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const seen = new Uint8Array(w * h);
  const around = (p: number) => {
    const px = p % w;
    return [px ? p - 1 : -1, px < w - 1 ? p + 1 : -1, p - w, p + w];
  };
  const start = y * w + x;
  seen[start] = 1;
  let edge = [start];
  if (!near[start]) {
    // First the open middle, then a few steps out to the line itself.
    const stack = [start];
    edge = [];
    while (stack.length) {
      const p = stack.pop()!;
      for (const q of around(p)) {
        if (q < 0 || q >= w * h || seen[q]) continue;
        if (near[q]) edge.push(p);
        else (seen[q] = 1), stack.push(q);
      }
    }
  }
  const steps = near[start] ? Infinity : GAP * 3;
  for (let n = 0; n < steps && edge.length; n++) {
    const out: number[] = [];
    for (const p of edge) {
      if (lines[p] < LINE) continue;
      for (const q of around(p)) if (q >= 0 && q < w * h && !seen[q]) (seen[q] = 1), out.push(q);
    }
    edge = out;
  }
  for (let p = 0; p < w * h; p++) {
    if (!seen[p]) continue;
    // The soft edge of a line gets color under it, so there's no white rim.
    const k = lines[p] / 255;
    data[p * 4] = r * k;
    data[p * 4 + 1] = g * k;
    data[p * 4 + 2] = b * k;
  }
}

export function ColorIn({ page }: { page: Coloring }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const lines = useRef<Uint8Array | null>(null);
  const near = useRef<Uint8Array | null>(null);
  const past = useRef<ImageData[]>([]);
  const [color, setColor] = useState<string>(COLORS[6][1]);
  const [steps, setSteps] = useState(0);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let gone = false;
    const img = new Image();
    img.src = colorArt(page.id);
    img.decode().then(() => {
      const c = canvas.current;
      if (gone || !c) return;
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      const g = c.getContext("2d", { willReadFrequently: true })!;
      g.drawImage(img, 0, 0);
      const { data } = g.getImageData(0, 0, c.width, c.height);
      lines.current = Uint8Array.from({ length: c.width * c.height }, (_, i) => data[i * 4]);
      near.current = nearLines(lines.current, c.width, c.height);
      past.current = [];
      setSteps(0);
      setReady(true);
    }, () => {});
    return () => void (gone = true);
  }, [page.id]);
  const g = () => canvas.current!.getContext("2d", { willReadFrequently: true })!;
  function tap(e: React.PointerEvent<HTMLCanvasElement>) {
    const c = canvas.current!;
    if (!lines.current) return;
    const at = c.getBoundingClientRect();
    const x = Math.floor(((e.clientX - at.left) / at.width) * c.width);
    const y = Math.floor(((e.clientY - at.top) / at.height) * c.height);
    if (x < 0 || y < 0 || x >= c.width || y >= c.height) return;
    // Little fingers land on lines. Look close by for a shape to fill.
    let spot: [number, number] | null = null;
    for (let r = 0; r <= 12 && !spot; r += 3) for (const [dx, dy] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r], [r, r], [-r, -r], [r, -r], [-r, r]]) {
      const [i, j] = [x + dx, y + dy];
      if (!spot && i >= 0 && j >= 0 && i < c.width && j < c.height && lines.current[j * c.width + i] >= 230) spot = [i, j];
    }
    if (!spot) return;
    const before = g().getImageData(0, 0, c.width, c.height);
    const now = new ImageData(new Uint8ClampedArray(before.data), c.width, c.height);
    pour(now, lines.current, near.current!, spot[0], spot[1], color);
    g().putImageData(now, 0, 0);
    past.current = [...past.current.slice(-14), before];
    setSteps(past.current.length);
    sfx.tick();
  }
  function undo() {
    const last = past.current.pop();
    if (last) g().putImageData(last, 0, 0);
    setSteps(past.current.length);
  }
  function wipe() {
    const c = canvas.current!;
    const d = g().getImageData(0, 0, c.width, c.height);
    past.current = [...past.current.slice(-14), d];
    const clean = new ImageData(c.width, c.height);
    lines.current!.forEach((v, i) => clean.data.set([v, v, v, 255], i * 4));
    g().putImageData(clean, 0, 0);
    setSteps(past.current.length);
  }
  const i = COLORING.findIndex((c) => c.id === page.id);
  const next = COLORING[(i + 1) % COLORING.length];
  return (
    <div className="activity-room">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-9">
        <div className="flex flex-wrap items-center gap-3 print:hidden">
          <Link href="/lula/little/activities#color" className="little-btn little-btn-plain">
            All activities
          </Link>
          <h1 className="ml-1 flex-1 basis-60 text-4xl sm:text-5xl">{page.name}</h1>
        </div>
        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem] print:mt-0 print:block">
          <div className="color-paper">
            <canvas ref={canvas} width={1200} height={1550} onPointerUp={tap} className="color-canvas" role="img" aria-label={`${page.name}, a coloring page. Tap a shape to color it.`} />
            {/* The mark goes on the paper, so a printed page still says where it came from. */}
            <p className="flex items-center justify-center gap-2 px-4 pb-3 pt-1 text-sm font-bold text-[#101d38]">
              <LittlesMark className="h-8 w-8 shrink-0" /> {page.name}. LULA Littles. Free at 4everforward.net/lula/little
            </p>
          </div>
          <div className="contents print:hidden lg:block lg:sticky lg:top-20">
          <div className="color-tray">
            <div role="group" aria-label="Pick a color" className="grid grid-cols-8 gap-2 lg:grid-cols-4 lg:gap-3">
              {COLORS.map(([name, hex]) => (
                <button key={hex} type="button" aria-label={name} aria-pressed={color === hex} onClick={() => (setColor(hex), say(name))} className="color-dab" style={{ background: hex }} />
              ))}
            </div>
          </div>
          <div className="color-more">
            <div className="grid grid-cols-2 gap-3">
              <button type="button" className="little-btn little-btn-plain" disabled={!steps} onClick={undo}>Undo</button>
              <button type="button" className="little-btn little-btn-plain" disabled={!ready} onClick={wipe}>Start over</button>
              <button type="button" className={cn("little-btn col-span-2")} onClick={() => window.print()}>
                <Printer className="mr-2.5 h-6 w-6" aria-hidden /> Print it
              </button>
              <Link href={`/lula/little/activities/color/${next.id}`} className="little-btn little-btn-gold col-span-2">Next page</Link>
            </div>
            <p className="mt-4 text-lg max-lg:hidden">Pick a color and tap a shape. Print it any time, blank or colored in.</p>
          </div>
          </div>
        </div>
        <CheckWork key={page.id} sheet={page} seed={1} painted={()=>{
          if (!ready || !steps || !lines.current) return false;
          const c = canvas.current!;
          const pixels = g().getImageData(0,0,c.width,c.height).data;
          return lines.current.some((v,i)=>pixels[i*4]!==v || pixels[i*4+1]!==v || pixels[i*4+2]!==v);
        }}/>
      </div>
    </div>
  );
}
