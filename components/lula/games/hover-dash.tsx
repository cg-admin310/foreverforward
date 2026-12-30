"use client";

// Hover Dash: an endless run across Tessel. Three hearts, one good time.

import { useEffect, useRef } from "react";
import { DRONE_COLORS } from "@/lib/lula/drone";
import { rng } from "@/lib/lula/math";
import { useLula } from "@/lib/lula/progress";
import { sfx } from "@/lib/lula/sound";
import { SKIN, TOPS } from "@/lib/lula/catalog";
import { Rivals } from "./rivals";
import type { GameProps } from "./types";

interface Thing {
  x: number;
  kind: "rock" | "high" | "gem";
  y: number;
  gone?: boolean;
}
const GROUND = 0;

export default function HoverDash({ onDone, race }: GameProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const input = useRef({ jump: false, duck: false });
  const { look, drone } = useLula();
  const done = useRef(onDone);
  useEffect(() => void (done.current = onDone));

  useEffect(() => {
    const el = canvas.current!;
    const c = el.getContext("2d")!;
    const r = rng(race?.seed ?? Math.floor(Math.random() * 1e9));
    const things: Thing[] = [];
    let next = 16;
    let [dist, y, vy, hearts, safe, gems, t, last, raf, sent, over] = [0, 0, 0, 3, 0, 0, 0, performance.now(), 0, 0, false];
    // Ten gems in a row without missing one earns a shield. It takes one hit for you.
    let [chain, shield] = [0, false];
    let sparks: { x: number; y: number; vx: number; vy: number; left: number; color: string }[] = [];
    const burst = (x: number, up: number, color: string, many: number) => {
      for (let i = 0; i < many; i++) sparks.push({ x, y: up, vx: (Math.random() - 0.3) * 9, vy: Math.random() * 7, left: 0.5, color });
    };
    const key = (down: boolean) => (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if ([" ", "arrowup", "w"].includes(k)) input.current.jump = down;
      else if (["arrowdown", "s"].includes(k)) input.current.duck = down;
      else return;
      e.preventDefault();
    };
    const [kd, ku] = [key(true), key(false)];
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);
    const frame = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      t += dt;
      const speed = Math.min(21, 9 + t * 0.16);
      dist += speed * dt;
      // The layout comes from the seed and how far along it is, so friends see the same one.
      while (next < dist + 40) {
        const roll = r();
        things.push({ x: next, kind: roll < 0.5 ? "rock" : "high", y: roll < 0.5 ? 0 : 1.25 });
        if (r() < 0.6) for (let i = 0; i < 3; i++) things.push({ x: next + 3 + i * 1.2, kind: "gem", y: r() < 0.5 ? 0.6 : 1.9 });
        next += 8.5 + r() * 7 + Math.min(6, next / 160);
      }
      const { jump, duck } = input.current;
      if (jump && y <= GROUND + 0.01) {
        vy = 10.5;
        sfx.tick();
      }
      vy -= (duck ? 60 : 27) * dt;
      y = Math.max(GROUND, y + vy * dt);
      if (y === GROUND) vy = 0;
      safe -= dt;
      const tall = duck ? 0.85 : 1.7;
      for (const o of things) {
        if (o.gone || Math.abs(o.x - dist) > 0.75) continue;
        const [lo, hi] = o.kind === "rock" ? [0, 0.95] : o.kind === "high" ? [1.15, 3.2] : [o.y - 0.4, o.y + 0.5];
        if (y >= hi || y + tall <= lo) continue;
        if (o.kind === "gem") {
          o.gone = true;
          gems++;
          chain++;
          burst(o.x, o.y, "#5CF2D6", 5);
          if (chain >= 10 && !shield) {
            chain = 0;
            shield = true;
            sfx.right();
          } else sfx.tick();
        } else if (safe <= 0) {
          if (shield) shield = false;
          else hearts--;
          chain = 0;
          safe = 1.4;
          burst(o.x, 0.8, "#FF8A5C", 16);
          sfx.wrong();
        }
      }
      for (const o of things)
        if (o.kind === "gem" && !o.gone && o.x < dist - 1) {
          o.gone = true;
          chain = 0;
        }
      while (things.length && things[0].x < dist - 8) things.shift();
      sparks = sparks.filter((p) => (p.left -= dt) > 0);
      for (const p of sparks) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy -= 18 * dt;
      }
      if (race && now - sent > 250) {
        sent = now;
        race.report(dist);
      }
      draw();
      if (hearts <= 0) {
        over = true;
        race?.report(dist);
        done.current({ score: Math.round(dist) + gems * 5, points: 0, note: `${Math.round(dist)} meters and ${gems} gem${gems === 1 ? "" : "s"}.` });
        return;
      }
      if (!over) raf = requestAnimationFrame(frame);
    };
    function draw() {
      const dpr = Math.min(2, devicePixelRatio || 1);
      const [w, h] = [el.clientWidth, el.clientHeight];
      if (el.width !== Math.round(w * dpr)) el.width = Math.round(w * dpr);
      if (el.height !== Math.round(h * dpr)) el.height = Math.round(h * dpr);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      const s = Math.max(30, Math.min(h / 9, w / 14));
      const base = h * 0.78;
      const sky = c.createLinearGradient(0, 0, 0, base);
      sky.addColorStop(0, "#1C5C8C");
      sky.addColorStop(0.65, "#7CCFD0");
      sky.addColorStop(1, "#FFD9A0");
      c.fillStyle = sky;
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#FFD7AC";
      c.beginPath();
      c.arc(w * 0.78, h * 0.24, h * 0.11, 0, 7);
      c.fill();
      c.strokeStyle = "#FFF1D6";
      c.lineWidth = h * 0.014;
      c.beginPath();
      c.ellipse(w * 0.78, h * 0.24, h * 0.2, h * 0.045, -0.3, 0, 7);
      c.stroke();
      for (const [k, color, r0] of [[0.15, "#8FB9A8", 0.3], [0.4, "#4FA082", 0.2]] as const) {
        c.fillStyle = color;
        const gap = w * 0.33;
        for (let i = -1; i < 5; i++) (c.beginPath(), c.arc(i * gap - ((dist * s * k) % gap), base + h * 0.06, w * r0, 0, 7), c.fill());
      }
      // Rooftops and lit windows, past the hills.
      const block = s * 1.9;
      const from = Math.floor((dist * s * 0.55) / block);
      for (let i = from - 1; i < from + w / block + 2; i++) {
        const tall = s * (1.1 + 1.7 * Math.abs(Math.sin(i * 12.9)));
        const bx = i * block - dist * s * 0.55;
        c.fillStyle = i % 2 ? "#2C5F7C" : "#27506F";
        c.fillRect(bx, base - tall, block * 0.8, tall);
        c.fillStyle = "#FFE08A";
        for (let k = 0; k < 6; k++) if (Math.sin(i * 7 + k * 5) > -0.2) c.fillRect(bx + block * (k % 2 ? 0.46 : 0.18), base - tall + s * (0.25 + Math.floor(k / 2) * 0.45), s * 0.22, s * 0.2);
      }
      c.fillStyle = "#D9774C";
      c.fillRect(0, base, w, h);
      c.fillStyle = "#F6E3BD";
      c.fillRect(0, base, w, h * 0.025);
      const X = (x: number) => w * 0.24 + (x - dist) * s;
      const Y = (v: number) => base - v * s;
      for (const o of things) {
        if (o.gone) continue;
        const x = X(o.x);
        if (o.kind === "rock") {
          c.fillStyle = "#6B3A55";
          c.beginPath();
          c.moveTo(x - s * 0.6, base);
          c.lineTo(x - s * 0.2, Y(1));
          c.lineTo(x + s * 0.3, Y(0.75));
          c.lineTo(x + s * 0.6, base);
          c.fill();
        } else if (o.kind === "high") {
          c.fillStyle = "#5A3B7A";
          c.beginPath();
          c.ellipse(x, Y(1.75), s * 0.7, s * 0.42, 0, 0, 7);
          c.fill();
          c.fillStyle = "#FF4B3A";
          c.beginPath();
          c.arc(x - s * 0.4, Y(1.75), s * 0.13, 0, 7);
          c.fill();
          c.fillStyle = "#1C2643";
          c.fillRect(x - s * 0.8, Y(2.3), s * 1.6, s * 0.08);
        } else {
          c.fillStyle = "#5CF2D6";
          c.beginPath();
          c.moveTo(x, Y(o.y + 0.3));
          c.lineTo(x + s * 0.22, Y(o.y));
          c.lineTo(x, Y(o.y - 0.3));
          c.lineTo(x - s * 0.22, Y(o.y));
          c.fill();
        }
      }
      const { duck } = input.current;
      if (safe <= 0 || Math.floor(t * 14) % 2) {
        const x = X(dist);
        const f = Y(y + 0.18 + Math.sin(t * 6) * 0.04);
        const k = duck ? 0.5 : 1;
        c.fillStyle = "#FFC93C";
        c.beginPath();
        c.roundRect(x - s * 0.65, f, s * 1.3, s * 0.13, s * 0.06);
        c.fill();
        c.fillStyle = "#5CF2D6";
        c.fillRect(x - s * 0.45, f + s * 0.13, s * 0.9, s * 0.05);
        c.fillStyle = "#263A6B";
        c.fillRect(x - s * 0.2, f - s * 0.55 * k, s * 0.4, s * 0.55 * k);
        c.fillStyle = TOPS[look.top].color;
        c.beginPath();
        c.roundRect(x - s * 0.27, f - s * 1.1 * k, s * 0.54, s * 0.62 * k, s * 0.14);
        c.fill();
        c.fillStyle = SKIN[look.skin];
        c.beginPath();
        c.arc(x + s * 0.04, f - s * (1.1 * k + 0.22), s * 0.25, 0, 7);
        c.fill();
        c.fillStyle = "#17110E";
        c.beginPath();
        c.arc(x + s * 0.02, f - s * (1.1 * k + 0.27), s * 0.26, Math.PI, 0);
        c.fill();
        c.fillStyle = DRONE_COLORS[drone.color].color;
        c.beginPath();
        c.arc(x - s * 0.95, f - s * (1.6 + Math.sin(t * 3) * 0.1), s * 0.2, 0, 7);
        c.fill();
      }
      for (const p of sparks) {
        c.globalAlpha = p.left * 2;
        c.fillStyle = p.color;
        c.fillRect(X(p.x), Y(p.y), s * 0.12, s * 0.12);
      }
      c.globalAlpha = 1;
      if (shield) {
        c.strokeStyle = "#5CF2D6";
        c.lineWidth = s * 0.07;
        c.beginPath();
        c.arc(X(dist), Y(y + (duck ? 0.6 : 0.95)), s * (duck ? 0.85 : 1.1), 0, 7);
        c.stroke();
      }
      c.fillStyle = "#FFFFFF";
      c.font = `800 ${Math.round(s * 0.62)}px sans-serif`;
      c.fillText(`${Math.round(dist)} m`, 16, s * 0.9);
      for (let i = 0; i < 3; i++) {
        c.fillStyle = i < hearts ? "#FF4B7A" : "#0A153344";
        c.beginPath();
        c.arc(26 + i * s * 0.55, s * 1.45, s * 0.18, 0, 7);
        c.fill();
      }
      c.fillStyle = "#0A153366";
      c.fillRect(16, s * 1.85, s * 2.4, s * 0.16);
      c.fillStyle = "#5CF2D6";
      c.fillRect(16, s * 1.85, s * 2.4 * (shield ? 1 : chain / 10), s * 0.16);
    }
    raf = requestAnimationFrame(frame);
    return () => {
      over = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", kd);
      window.removeEventListener("keyup", ku);
    };
    // One run per mount. Looks can't change mid-run.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hold = (k: "jump" | "duck") => ({
    onPointerDown: () => void (input.current[k] = true),
    onPointerUp: () => void (input.current[k] = false),
    onPointerLeave: () => void (input.current[k] = false),
    onPointerCancel: () => void (input.current[k] = false),
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });
  return (
    <div className="relative flex h-full min-h-[24rem] flex-col">
      <canvas ref={canvas} className="min-h-0 w-full flex-1" role="img" aria-label="Hover Dash. Jump over rocks and duck under robots." />
      {race && <Rivals race={race} unit="m" />}
      <div className="grid shrink-0 touch-none select-none grid-cols-2 gap-3 p-3">
        <button type="button" className="min-h-16 rounded-xl bg-[var(--panel)] text-xl font-extrabold" {...hold("duck")}>
          Duck <span className="text-sm font-semibold text-[var(--soft)] [@media(pointer:coarse)]:hidden">down arrow</span>
        </button>
        <button type="button" className="min-h-16 rounded-xl bg-[var(--gold)] text-xl font-extrabold text-[var(--ink)]" {...hold("jump")}>
          Jump <span className="text-sm font-semibold [@media(pointer:coarse)]:hidden">space</span>
        </button>
      </div>
    </div>
  );
}
