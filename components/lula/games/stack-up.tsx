"use client";

// Stack Up: drop each floor on the last one. What hangs over falls off.

import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { rng } from "@/lib/lula/math";
import { sfx } from "@/lib/lula/sound";
import { Rivals } from "./rivals";
import type { GameProps } from "./types";

const COLORS = ["#FFC93C", "#FF8A5C", "#FF6B7A", "#FF8FC0", "#B79CFF", "#6F9BFF", "#38C6D9", "#19C3A6", "#8CBF62"];
interface Floor {
  x: number;
  w: number;
}
interface Bit extends Floor {
  y: number;
  vy: number;
  c: string;
}

export default function StackUp({ onDone, race }: GameProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [count, setCount] = useState(0);
  const drop = useRef<() => void>(() => {});
  const done = useRef(onDone);
  useEffect(() => void (done.current = onDone));
  const press = useCallback(() => drop.current(), []);

  useEffect(() => {
    const el = canvas.current!;
    const c = el.getContext("2d")!;
    const r = rng(race?.seed ?? Math.floor(Math.random() * 1e9));
    const tower: Floor[] = [{ x: 0, w: 4 }];
    let bits: Bit[] = [];
    let [t, cam, perfect, last, raf, over, flash] = [0, 0, 0, performance.now(), 0, 0, 0];
    let phase = r() * 6.28;
    let pace = 1.5;
    const top = () => tower[tower.length - 1];
    const here = () => Math.sin(phase + t * pace) * 4.2;
    drop.current = () => {
      if (over) return;
      const under = top();
      let x = here();
      const off = x - under.x;
      if (Math.abs(off) >= under.w) {
        bits.push({ x, w: under.w, y: tower.length, vy: 0, c: COLORS[tower.length % COLORS.length] });
        over = 1.1;
        sfx.wrong();
        return;
      }
      if (Math.abs(off) < 0.14) {
        // Dead on: it grows back a little.
        x = under.x;
        perfect++;
        flash = 1;
        tower.push({ x, w: Math.min(4, under.w + 0.12) });
        sfx.right();
      } else {
        const w = under.w - Math.abs(off);
        const cut = Math.abs(off);
        bits.push({ x: off > 0 ? x + under.w / 2 - cut / 2 : x - under.w / 2 + cut / 2, w: cut, y: tower.length, vy: 0, c: COLORS[tower.length % COLORS.length] });
        tower.push({ x: under.x + off / 2, w });
        sfx.tick();
      }
      setCount(tower.length - 1);
      race?.report(tower.length - 1);
      t = 0;
      phase = r() * 6.28;
      pace = Math.min(3.6, 1.5 + tower.length * 0.045);
    };
    const key = (e: KeyboardEvent) => {
      if (e.repeat || (e.key !== " " && e.key !== "ArrowDown")) return;
      e.preventDefault();
      drop.current();
    };
    window.addEventListener("keydown", key);
    const frame = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      t += dt;
      flash = Math.max(0, flash - dt * 2.5);
      cam += (Math.max(0, tower.length - 5) - cam) * Math.min(1, dt * 5);
      const dpr = Math.min(2, devicePixelRatio || 1);
      const [w, h] = [el.clientWidth, el.clientHeight];
      if (el.width !== Math.round(w * dpr)) el.width = Math.round(w * dpr);
      if (el.height !== Math.round(h * dpr)) el.height = Math.round(h * dpr);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      const s = Math.min(w / 13, h / 10);
      // The higher you build, the closer you get to space.
      const up = Math.min(1, cam / 45);
      const sky = c.createLinearGradient(0, 0, 0, h);
      const mix = (a: number[], b: number[]) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * up)).join()})`;
      sky.addColorStop(0, mix([92, 184, 205], [10, 21, 51]));
      sky.addColorStop(1, mix([255, 217, 160], [52, 72, 127]));
      c.fillStyle = sky;
      c.fillRect(0, 0, w, h);
      const Y = (n: number) => h - s * 1.2 - (n - cam) * s;
      if (cam < 9) {
        c.fillStyle = "#8CBF62";
        c.fillRect(0, Y(0) + s, w, h);
      }
      const slab = (f: Floor, n: number, color: string) => {
        const x = w / 2 + (f.x - f.w / 2) * s;
        c.fillStyle = color;
        c.fillRect(x, Y(n), f.w * s, s * 0.96);
        c.fillStyle = "#0F1E4530";
        c.fillRect(x, Y(n) + s * 0.76, f.w * s, s * 0.2);
        c.fillStyle = "#FFF6DC";
        for (let k = 0.3; k + 0.35 < f.w; k += 0.75) c.fillRect(x + k * s, Y(n) + s * 0.24, s * 0.34, s * 0.34);
      };
      tower.forEach((f, n) => n > cam - 3 && slab(f, n, n === tower.length - 1 && flash > 0 ? "#FFFFFF" : COLORS[n % COLORS.length]));
      if (!over) slab({ x: here(), w: top().w }, tower.length, COLORS[tower.length % COLORS.length]);
      for (const b of bits) {
        b.vy += 18 * dt;
        b.y -= b.vy * dt;
        slab(b, b.y, b.c);
      }
      bits = bits.filter((b) => b.y > cam - 4);
      if (over > 0) {
        over -= dt;
        if (over <= 0) {
          over = -1;
          const n = tower.length - 1;
          done.current({ score: n, points: 0, note: `${n} floor${n === 1 ? "" : "s"}, ${perfect} dead on.` });
          return;
        }
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", key);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one run per mount
  }, []);
  return (
    <div className="relative flex h-full min-h-[24rem] flex-col">
      <canvas ref={canvas} className="min-h-0 w-full flex-1 touch-none" role="img" aria-label="A tower, with the next floor sliding above it" onPointerDown={press} />
      <p className={cn("lula-shout pointer-events-none absolute left-4 top-3 text-5xl", count > 22 ? "text-white" : "text-[var(--ink)]")} aria-live="off">
        {count}
      </p>
      {race && <Rivals race={race} unit="floors" />}
      <div className="shrink-0 p-3">
        <button type="button" className="min-h-16 w-full rounded-xl bg-[var(--gold)] text-xl font-extrabold text-[var(--ink)]" onPointerDown={press} onKeyDown={(e) => e.key === "Enter" && !e.repeat && press()}>
          Drop <span className="text-sm font-semibold [@media(pointer:coarse)]:hidden">space</span>
        </button>
      </div>
    </div>
  );
}
