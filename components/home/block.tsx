"use client";

/**
 * The home page's neighborhood block at night: a drawn South LA street with
 * satellites crossing overhead. Five lit places are the five things Forever
 * Forward does. Picking one (tap, click, or keyboard) lights the building,
 * sends a signal up to a satellite, and shows who it's for with real links.
 *
 * The drawing is decoration (aria-hidden); the places are real buttons, so
 * everything works by keyboard and screen reader. With reduced motion the
 * satellites hold still and the signal appears without travelling.
 */

import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BLOCK, type BlockPlace } from "@/lib/data/block";
import { cn } from "@/lib/utils";

// Lamplight palette (see lib/brand/directions.ts, direction "b").
const C = {
  sky0: "#070F26",
  sky1: "#0F1E45",
  sky2: "#1B2D5C",
  ground: "#0A1533",
  far: "#14244D",
  mid: "#1B2D5C",
  lit: "#FFC85C",
  marigold: "#F2A93B",
  cream: "#FDE7C2",
  steel: "#B8C2DC",
  orbit: "#8FA9E8",
};

const W = 1200;
const H = 520;
const BASE = 440;

function subscribeReducedMotion(cb: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}
// The 3D street loads only on devices that can run it; everyone else keeps
// the drawing (which is also the first frame while the 3D loads).
const BlockScene = dynamic(() => import("./block-scene"), { ssr: false });

type Capability = "none" | "medium" | "high";
let capabilityCache: Capability | null = null;
function readCapability(): Capability {
  if (capabilityCache) return capabilityCache;
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean; effectiveType?: string } };
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const memory = nav.deviceMemory ?? 8;
  const cores = nav.hardwareConcurrency ?? 8;
  const slow = nav.connection?.saveData || /2g/.test(nav.connection?.effectiveType ?? "");
  let webgl = false;
  try {
    const c = document.createElement("canvas");
    webgl = !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    webgl = false;
  }
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  capabilityCache =
    !webgl || reduced || slow || memory <= 2 || cores <= 2 ? "none" : memory >= 8 && cores >= 8 && !coarse ? "high" : "medium";
  return capabilityCache;
}
function useCapability(): Capability {
  return useSyncExternalStore(subscribeReducedMotion, readCapability, () => "none");
}

function useReducedMotion() {
  return useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => true, // server: render the still version
  );
}

/** A small seeded random, so stars and windows land the same way every render. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const ORBITS = [
  { d: "M -60 150 Q 600 -70 1260 120", dur: 46 },
  { d: "M -60 60 Q 520 180 1260 40", dur: 64 },
  { d: "M 1260 190 Q 700 10 -60 200", dur: 82 },
];

function Satellite({ glow = false }: { glow?: boolean }) {
  return (
    <g>
      {glow && <circle r="14" fill={C.lit} opacity="0.18" />}
      <rect x="-13" y="-2" width="9" height="4" fill={C.orbit} opacity="0.9" />
      <rect x="4" y="-2" width="9" height="4" fill={C.orbit} opacity="0.9" />
      <rect x="-4" y="-3" width="8" height="6" rx="1" fill={C.steel} />
      <circle r="1.2" cx="0" cy="-4" fill={glow ? C.lit : C.cream} />
    </g>
  );
}

function Skyline() {
  // Low background buildings with a scatter of lit windows.
  const parts = useMemo(() => {
    const r = rng(7);
    const out: { x: number; w: number; h: number; windows: { x: number; y: number; o: number }[] }[] = [];
    let x = -10;
    while (x < W + 10) {
      const w = 40 + Math.round(r() * 60);
      const h = 50 + Math.round(r() * 90);
      const windows: { x: number; y: number; o: number }[] = [];
      for (let wy = BASE - h + 10; wy < BASE - 14; wy += 16) {
        for (let wx = x + 8; wx < x + w - 10; wx += 14) {
          if (r() < 0.32) windows.push({ x: wx, y: wy, o: 0.25 + r() * 0.55 });
        }
      }
      out.push({ x, w, h, windows });
      x += w + Math.round(r() * 6);
    }
    return out;
  }, []);
  return (
    <g>
      {parts.map((b, i) => (
        <g key={i}>
          <rect x={b.x} y={BASE - b.h} width={b.w} height={b.h} fill={C.far} />
          {b.windows.map((wn, j) => (
            <rect key={j} x={wn.x} y={wn.y} width="5" height="7" fill={C.lit} opacity={wn.o * 0.6} />
          ))}
        </g>
      ))}
    </g>
  );
}

function Palm({ x, h = 120, flip = false }: { x: number; h?: number; flip?: boolean }) {
  const s = flip ? -1 : 1;
  const top = BASE - h;
  return (
    <g stroke={C.sky0} strokeLinecap="round" fill="none">
      <path d={`M ${x} ${BASE} Q ${x + 10 * s} ${BASE - h / 2} ${x + 4 * s} ${top}`} strokeWidth="5" />
      {[-60, -25, 10, 40, 75].map((a) => {
        const rad = ((a - 90) * Math.PI) / 180;
        const ex = x + 4 * s + Math.cos(rad) * 34 * s;
        const ey = top + Math.sin(rad) * 34 + 18;
        return <path key={a} d={`M ${x + 4 * s} ${top} Q ${(x + 4 * s + ex) / 2} ${top - 10} ${ex} ${ey}`} strokeWidth="4" />;
      })}
    </g>
  );
}

function Windows({ x, y, cols, rows, w = 10, h = 12, gx = 8, gy = 10, on, seed }: {
  x: number; y: number; cols: number; rows: number; w?: number; h?: number; gx?: number; gy?: number; on: boolean; seed: number;
}) {
  const r = rng(seed);
  const cells = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const base = 0.35 + r() * 0.4;
      cells.push(
        <rect
          key={`${row}-${col}`}
          x={x + col * (w + gx)}
          y={y + row * (h + gy)}
          width={w}
          height={h}
          fill={C.lit}
          opacity={on ? 0.95 : base}
          style={{ transition: "opacity 400ms ease" }}
        />,
      );
    }
  }
  return <g>{cells}</g>;
}

function Landmarks({ active }: { active: BlockPlace["id"] | null }) {
  const body = (id: BlockPlace["id"]) => (active === id ? "#2A4386" : C.mid);
  const on = (id: BlockPlace["id"]) => active === id;
  return (
    <g>
      {/* 1. Learning center: a small library with screen-lit windows */}
      <g>
        <polygon points="114,300 186,262 258,300" fill={body("learn")} />
        <rect x="120" y="300" width="132" height="140" fill={body("learn")} />
        <Windows x={136} y={322} cols={3} rows={2} w={22} h={30} gx={14} gy={16} on={on("learn")} seed={11} />
        <rect x="170" y="404" width="32" height="36" fill={C.sky0} />
      </g>
      {/* 2. Training: an office tower with a server floor and a mast */}
      <g>
        <rect x="352" y="232" width="116" height="208" fill={body("train")} />
        <line x1="410" y1="232" x2="410" y2="206" stroke={body("train")} strokeWidth="4" />
        <circle cx="410" cy="204" r="3" fill={on("train") ? C.lit : C.cream} />
        <Windows x={366} y={248} cols={5} rows={6} w={12} h={14} gx={6} gy={12} on={on("train")} seed={23} />
        {[0, 1, 2].map((i) => (
          <rect key={i} x="366" y={412 + i * 8} width="88" height="3" fill={C.lit} opacity={on("train") ? 0.9 : 0.35} />
        ))}
      </g>
      {/* 3. Future tech: a house with a dish on the roof */}
      <g>
        <polygon points="560,334 640,286 720,334" fill={body("explore")} />
        <rect x="572" y="334" width="136" height="106" fill={body("explore")} />
        <Windows x={590} y={354} cols={2} rows={1} w={30} h={26} gx={40} on={on("explore")} seed={31} />
        <rect x="626" y="396" width="28" height="44" fill={C.sky0} />
        <g transform="translate(652 276) rotate(-28)">
          <path d="M -18 0 A 18 9 0 0 0 18 0 Z" fill={C.steel} />
          <line x1="0" y1="2" x2="0" y2="-16" stroke={C.steel} strokeWidth="2" />
          <circle cx="0" cy="-17" r="2.5" fill={on("explore") ? C.lit : C.cream} />
        </g>
      </g>
      {/* 4. Tech help: a community hall wired to its neighbors */}
      <g>
        <polygon points="780,296 856,256 932,296" fill={body("help")} />
        <rect x="851" y="236" width="10" height="24" fill={body("help")} />
        <rect x="786" y="296" width="140" height="144" fill={body("help")} />
        <Windows x={802} y={316} cols={4} rows={2} w={18} h={26} gx={14} gy={18} on={on("help")} seed={41} />
        <rect x="840" y="398" width="32" height="42" fill={C.sky0} />
        <g stroke={C.lit} strokeWidth="1.5" strokeDasharray="4 5" opacity={on("help") ? 0.9 : 0} style={{ transition: "opacity 400ms ease" }}>
          <path d="M 786 340 Q 740 320 708 360" fill="none" />
          <path d="M 926 340 Q 960 316 996 346" fill="none" />
        </g>
      </g>
      {/* 5. Gather: an outdoor movie screen in the park */}
      <g>
        <rect x="1006" y="374" width="6" height="66" fill={C.sky0} />
        <rect x="1112" y="374" width="6" height="66" fill={C.sky0} />
        <rect x="998" y="300" width="128" height="78" rx="3" fill={on("gather") ? C.cream : C.sky2} style={{ transition: "fill 400ms ease" }} />
        <rect x="1004" y="306" width="116" height="66" fill={on("gather") ? C.lit : "#2A4386"} opacity={on("gather") ? 0.85 : 1} style={{ transition: "fill 400ms ease" }} />
        {[1020, 1046, 1074, 1100].map((cx, i) => (
          <g key={cx} fill={C.sky0}>
            <circle cx={cx} cy={418 - (i % 2) * 4} r="7" />
            <rect x={cx - 10} y={424 - (i % 2) * 4} width="20" height="20" rx="8" />
          </g>
        ))}
      </g>
    </g>
  );
}

export function NeighborhoodBlock() {
  const reduced = useReducedMotion();
  const [active, setActive] = useState<BlockPlace["id"] | null>(null);
  const uid = useId();
  const panelId = `${uid}-panel`;
  const place = BLOCK.find((p) => p.id === active) ?? null;

  const stars = useMemo(() => {
    const r = rng(3);
    return Array.from({ length: 70 }, () => ({ x: r() * W, y: r() * 230, s: 0.6 + r() * 1.2, o: 0.25 + r() * 0.6 }));
  }, []);

  const toggle = (id: BlockPlace["id"]) => setActive((cur) => (cur === id ? null : id));

  // Mount the 3D street once the page is idle and the hero is near the screen;
  // pause it whenever it scrolls away.
  const capability = useCapability();
  const stageRef = useRef<HTMLDivElement>(null);
  const [mount, setMount] = useState(false);
  const [visible, setVisible] = useState(true);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (capability === "none") return;
    const el = stageRef.current;
    if (!el || !("IntersectionObserver" in window)) return;
    let idle = 0;
    const io = new IntersectionObserver((entries) => {
      const on = entries.some((e) => e.isIntersecting);
      setVisible(on);
      if (on && !idle) {
        const start = () => setMount(true);
        const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
        idle = w.requestIdleCallback ? w.requestIdleCallback(start, { timeout: 1500 }) : window.setTimeout(start, 600);
      }
    });
    io.observe(el);
    return () => io.disconnect();
  }, [capability]);
  const live = mount && ready;

  return (
    <div>
      <div ref={stageRef} className="relative overflow-hidden rounded-3xl border border-[#1B2D5C]" style={{ aspectRatio: `${W} / ${H}` }}>
        {mount && capability !== "none" && (
          <div className={cn("absolute inset-0 transition-opacity duration-700", ready ? "opacity-100" : "opacity-0")}>
            <BlockScene
              active={active}
              onPick={toggle}
              onReady={() => setReady(true)}
              quality={capability === "high" ? "high" : "medium"}
              paused={!visible}
            />
          </div>
        )}
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className={cn("absolute inset-0 h-full w-full transition-opacity duration-700", live && "pointer-events-none opacity-0")}
          aria-hidden="true"
          focusable="false"
        >
          <defs>
            <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={C.sky0} />
              <stop offset="0.65" stopColor={C.sky1} />
              <stop offset="1" stopColor={C.sky2} />
            </linearGradient>
            <radialGradient id={`${uid}-glow`}>
              <stop offset="0" stopColor={C.lit} stopOpacity="0.45" />
              <stop offset="1" stopColor={C.lit} stopOpacity="0" />
            </radialGradient>
            {ORBITS.map((o, i) => (
              <path key={i} id={`${uid}-orbit-${i}`} d={o.d} />
            ))}
          </defs>

          <rect width={W} height={H} fill={`url(#${uid}-sky)`} />
          {stars.map((s, i) => (
            <circle key={i} cx={s.x} cy={s.y} r={s.s} fill="#F5F7FC" opacity={s.o} />
          ))}

          {/* Orbits and the satellites on them */}
          {ORBITS.map((o, i) => (
            <g key={i}>
              <use href={`#${uid}-orbit-${i}`} fill="none" stroke={C.orbit} strokeOpacity="0.18" strokeDasharray="2 7" />
              <g>
                {reduced ? (
                  <g transform={`translate(${[300, 760, 980][i]} ${[70, 112, 118][i]})`}>
                    <Satellite />
                  </g>
                ) : (
                  <g>
                    <Satellite />
                    <animateMotion dur={`${o.dur}s`} repeatCount="indefinite" begin={`-${i * 13}s`}>
                      <mpath href={`#${uid}-orbit-${i}`} />
                    </animateMotion>
                  </g>
                )}
              </g>
            </g>
          ))}

          <Skyline />
          <rect y={BASE} width={W} height={H - BASE} fill={C.ground} />
          <line x1="0" y1="482" x2={W} y2="482" stroke={C.steel} strokeOpacity="0.25" strokeDasharray="22 18" strokeWidth="2" />

          {/* The active place glows from the ground up */}
          {place && <ellipse cx={place.roof.x} cy={BASE - 30} rx="110" ry="120" fill={`url(#${uid}-glow)`} />}

          <Landmarks active={active} />
          <Palm x={300} h={150} />
          <Palm x={952} h={128} flip />
          <Palm x={1170} h={160} />
          {[70, 520, 760, 1150].map((x) => (
            <g key={x}>
              <rect x={x} y={BASE - 64} width="3" height="64" fill={C.sky0} />
              <circle cx={x + 1.5} cy={BASE - 66} r="4" fill={C.lit} opacity="0.9" />
              <circle cx={x + 1.5} cy={BASE - 66} r="14" fill={C.lit} opacity="0.12" />
            </g>
          ))}

          {/* The signal from the chosen place up to its satellite */}
          {place && (
            <g>
              <path
                id={`${uid}-signal`}
                d={`M ${place.roof.x} ${place.roof.y} Q ${(place.roof.x + place.relay.x) / 2 - 40} ${(place.roof.y + place.relay.y) / 2} ${place.relay.x} ${place.relay.y}`}
                fill="none"
                stroke={C.lit}
                strokeWidth="2"
                strokeDasharray="6 6"
              />
              {!reduced && (
                <circle r="4" fill={C.lit}>
                  <animateMotion dur="1.6s" repeatCount="indefinite">
                    <mpath href={`#${uid}-signal`} />
                  </animateMotion>
                </circle>
              )}
              <g transform={`translate(${place.relay.x} ${place.relay.y})`}>
                <Satellite glow />
              </g>
            </g>
          )}
        </svg>

        {/* The places, as real buttons over the drawing (tablet and up) */}
        <nav aria-label="Explore the block" className={cn("absolute inset-0 hidden", !live && "sm:block")}>
          <ul>
            {BLOCK.map((p) => (
              <li key={p.id} className="absolute -translate-x-1/2 -translate-y-full" style={{ left: `${(p.roof.x / W) * 100}%`, top: `${((p.roof.y - 14) / H) * 100}%` }}>
                <button
                  type="button"
                  onClick={() => toggle(p.id)}
                  aria-expanded={active === p.id}
                  aria-controls={panelId}
                  className={cn(
                    "flex min-h-11 items-center gap-2 rounded-full border py-1.5 pl-1.5 pr-3.5 text-sm font-semibold shadow-[0_8px_24px_rgba(7,15,38,0.45)] transition-colors",
                    active === p.id
                      ? "border-[#FFC85C] bg-[#FFC85C] text-[#0F1E45]"
                      : "border-[#FFC85C]/60 bg-[#0F1E45]/85 ff-dark text-[#F5F7FC] hover:border-[#FFC85C] hover:bg-[#1B2D5C]",
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      "grid h-7 w-7 place-items-center rounded-full text-xs font-bold tabular-nums",
                      active === p.id ? "bg-[#0F1E45] ff-dark text-[#FFC85C]" : "bg-[#F2A93B] text-[#0F1E45]",
                    )}
                  >
                    {p.n}
                  </span>
                  {p.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      {/* Phones: the same places as a row of buttons under the drawing */}
      <nav aria-label="Explore the block" className={cn("mt-4", !live && "sm:hidden")}>
        <ul className="flex flex-wrap gap-2">
          {BLOCK.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => toggle(p.id)}
                aria-expanded={active === p.id}
                aria-controls={panelId}
                className={cn(
                  "flex min-h-11 items-center gap-2 rounded-full border py-1.5 pl-1.5 pr-3.5 text-sm font-semibold",
                  active === p.id ? "border-[#FFC85C] bg-[#FFC85C] text-[#0F1E45]" : "border-[#FFC85C]/60 text-[#F5F7FC]",
                )}
              >
                <span aria-hidden className="grid h-7 w-7 place-items-center rounded-full bg-[#F2A93B] text-xs font-bold text-[#0F1E45]">
                  {p.n}
                </span>
                {p.label}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <div id={panelId} aria-live="polite" className="mt-5 min-h-[7.5rem] rounded-2xl border border-[#1B2D5C] bg-[#0A1533] ff-dark p-5 sm:p-6">
        {place ? (
          <div className="grid gap-4 md:grid-cols-[1fr_auto] md:items-end">
            <div>
              <p className="text-sm font-semibold text-[#FFC85C]">
                {place.n}. {place.name}
              </p>
              <p className="mt-1 text-sm text-[#B8C2DC]">{place.who}</p>
              <p className="mt-2 max-w-2xl leading-relaxed text-[#F5F7FC]">{place.line}</p>
            </div>
            <ul className="flex flex-wrap gap-3">
              {place.links.map((l, i) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className={cn(
                      "inline-flex min-h-11 items-center gap-2 rounded-xl px-4 font-semibold",
                      i === 0 ? "bg-[#F2A93B] text-[#0F1E45] hover:bg-[#FFC85C]" : "border border-[#B8C2DC]/50 text-[#F5F7FC] hover:border-[#F5F7FC]",
                    )}
                  >
                    {l.label}
                    {i === 0 && <ArrowRight className="h-4 w-4" aria-hidden />}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="leading-relaxed text-[#B8C2DC]">
            Five lit places, five things we do. Pick one to see what happens there and who it&apos;s for.
          </p>
        )}
      </div>
    </div>
  );
}
