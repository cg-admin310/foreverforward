"use client";

// What comes next, in 3D: a desk with a monitor showing the chat. The answer
// is built as a row of word tiles along the front of the desk, each dropping
// into place as it's picked. To the right, the candidates for the next word
// rise out of slots in the desk as bars, as tall as they are likely: tap a bar
// to pick that word. A desk lamp gives the corner a soft, warm light.
//
// Nothing moves on its own, so the stage draws on demand: a tile dropping in
// or a bar easing to its new height asks for frames only until it settles.

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { Pill3D, Stage3D, type SceneLabel, StageFloor } from "../stage-3d";
import { M, glow } from "../kit";
import { percent } from "./model";
import { EXAMPLE_NOTE } from "./view-flat";
import { COPY } from "./copy";
import { holdWordPrint, wordPrint } from "./word-texture";
import type { NextWordViewProps, Placed } from "./index";

/** The desk's top surface. */
const DESK_Y = 0.9;
const DESK_W = 11;
const DESK_D = 4.4;
const DESK_Z = 0.5;
/** The answer is built on a rail along the front of the desk. */
const ROW_Z = 2.05;
const RAIL_W = 10.2;
const RAIL_H = 0.06;
const ROW_MAX = RAIL_W - 0.6;
const BLOCK_H = 0.6;
const BLOCK_D = 0.66;
/** The candidates rise on the right of the desk; the monitor sits on the left. */
const BAR_CX = 1.6;
const BAR_Z = -0.35;
const BAR_GAP = 1.5;
const BAR_SCALE = 3.2;
const MON_X = -3.35;
const MON_Z = -0.75;
const SCREEN_W = 3.3;
const SCREEN_H = 2.05;

const blockWidth = (word: string) => 0.46 + word.length * 0.15;

function setCursor(on: boolean) {
  document.body.style.cursor = on ? "pointer" : "";
}

export default function NextWord3D({ prompt, words, options, shaped, finished, palette, reducedMotion, onPick }: NextWordViewProps) {
  // Never leave the pointer cursor behind when the view goes away.
  useEffect(() => () => setCursor(false), []);

  // Lay the sentence out left to right, shrinking it if it gets long.
  const widths = words.map((w) => blockWidth(w.word));
  const gap = 0.14;
  const total = widths.reduce((s, w) => s + w, 0) + gap * Math.max(0, widths.length - 1);
  const fit = Math.min(1, ROW_MAX / Math.max(total, 0.001));
  // Each block's center: where the row starts, plus every block and gap before it.
  const slots = widths.map((w, i) => {
    const before = widths.slice(0, i).reduce((s, v) => s + v + gap, 0);
    return (-total * fit) / 2 + (before + w / 2) * fit;
  });

  // One bar per word the demo follows. Their odds add up to 1.
  const bars = options.map((o, i) => ({ key: `w${i}`, word: o.word, p: shaped.named[i], index: i }));
  const barX = (i: number) => BAR_CX + (i - (bars.length - 1) / 2) * BAR_GAP;
  const barH = (p: number) => 0.12 + p * BAR_SCALE;

  // Words are printed on the tiles themselves; the bars carry a pill with the word and its odds.
  const labels: SceneLabel[] = [
    ...bars.map((b, i) => ({
      id: `bar-${words.length}-${b.key}`,
      priority: 2,
      position: [barX(i), DESK_Y + barH(b.p) + 0.32, BAR_Z],
      content: (
        <Pill3D color={palette.text} border={palette.signal}>
          {b.word}{" "}
          <span className="tabular-nums" style={{ color: palette.muted }}>
            {percent(b.p)}
          </span>
        </Pill3D>
      ),
    })),
    // Over the monitor: the question, so it's readable at every screen size
    // (the screen shows it too), and the note about the numbers.
    {
      id: "asked",
      priority: 1,
      position: [MON_X, DESK_Y + 0.55 + SCREEN_H + 0.35, MON_Z],
      content: (
        <span
          className="block max-w-[15rem] whitespace-normal rounded-md px-2 py-1 text-center font-semibold leading-snug"
          style={{ background: "rgba(0,0,0,0.72)", color: palette.text, fontSize: "max(13px, var(--pill-min, 12px))" }}
        >
          {COPY.stage.asked(prompt.ask)}
          <span className="mt-0.5 block font-normal" style={{ color: palette.muted }}>
            {finished ? COPY.stage.done : EXAMPLE_NOTE}
          </span>
        </span>
      ),
    },
  ];
  if (!words.length) {
    labels.push({
      id: "empty",
      priority: 3,
      position: [0, DESK_Y + 0.4, ROW_Z],
      content: <Pill3D color={palette.muted}>{COPY.stage.empty}</Pill3D>,
    });
  }

  return (
    <Stage3D
      palette={palette}
      label={COPY.stage.label(words.length, options.length)}
      camera={[0, 6.4, 11.5]}
      target={[0, 1.7, 0.2]}
      fov={40}
      minDistance={7}
      maxDistance={22}
      maxPolar={1.45}
      labels={labels}
      shadow={{ y: 0, size: 22, opacity: 0.5 }}
      animating={false}
    >
      <StageFloor radius={11} color={palette.panel} y={0} />
      <Desk palette={palette} />
      <Rail palette={palette} />
      <Monitor ask={prompt.ask} words={words} finished={finished} palette={palette} />
      <Keyboard />
      <Lamp />
      <Mug />

      {/* The word is part of the key, so a different word in the same slot drops in fresh. */}
      {words.map((w, i) => (
        <WordBlock
          key={`${i}-${w.word}`}
          word={w.word}
          x={slots[i]}
          width={widths[i] * fit}
          color={w.by === "auto" ? palette.signal : M.whitePlastic.color}
          ink={palette.bg}
          reducedMotion={reducedMotion}
        />
      ))}

      {bars.map((_, i) => (
        <Slot key={`slot-${i}`} x={barX(i)} />
      ))}
      {bars.map((b, i) => (
        <Bar
          key={`${words.length}-${b.key}`}
          x={barX(i)}
          height={barH(b.p)}
          color={palette.signal}
          reducedMotion={reducedMotion}
          onPick={() => onPick(b.index)}
        />
      ))}
    </Stage3D>
  );
}

/* ----------------------------------------------------------------------------
 * The set
 * ------------------------------------------------------------------------- */

function Desk({ palette }: { palette: NextWordViewProps["palette"] }) {
  const legH = DESK_Y - 0.06;
  return (
    <group>
      {/* A rug under the desk, so it stands somewhere */}
      <RoundedBox args={[DESK_W + 2.2, 0.02, DESK_D + 2.4]} radius={0.01} smoothness={2} position={[0, 0.01, DESK_Z + 0.4]}>
        <meshStandardMaterial color={palette.raised} roughness={0.95} />
      </RoundedBox>
      {/* Top */}
      <RoundedBox args={[DESK_W, 0.12, DESK_D]} radius={0.04} smoothness={3} position={[0, DESK_Y - 0.06, DESK_Z]}>
        <meshStandardMaterial {...M.wood} />
      </RoundedBox>
      {/* Steel frame: four legs, a rail under the top and a modesty panel at the back */}
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`${sx}${sz}`} position={[sx * (DESK_W / 2 - 0.3), legH / 2, DESK_Z + sz * (DESK_D / 2 - 0.3)]}>
            <boxGeometry args={[0.09, legH, 0.09]} />
            <meshStandardMaterial {...M.darkMetal} />
          </mesh>
        ))
      )}
      <mesh position={[0, DESK_Y - 0.17, DESK_Z - DESK_D / 2 + 0.3]}>
        <boxGeometry args={[DESK_W - 0.6, 0.1, 0.06]} />
        <meshStandardMaterial {...M.darkMetal} />
      </mesh>
      <mesh position={[0, DESK_Y * 0.55, DESK_Z - DESK_D / 2 + 0.32]}>
        <boxGeometry args={[DESK_W - 0.7, DESK_Y * 0.55, 0.03]} />
        <meshStandardMaterial {...M.rackSteel} />
      </mesh>
    </group>
  );
}

/** The rail the answer is built on, with a lit front edge. */
function Rail({ palette }: { palette: NextWordViewProps["palette"] }) {
  const lit = useMemo(() => glow(palette.signal, 1.5), [palette.signal]);
  return (
    <group position={[0, DESK_Y, ROW_Z]}>
      <RoundedBox args={[RAIL_W, RAIL_H, BLOCK_D + 0.34]} radius={0.025} smoothness={2} position={[0, RAIL_H / 2, 0]}>
        <meshStandardMaterial {...M.blackPlastic} />
      </RoundedBox>
      <mesh position={[0, RAIL_H + 0.002, (BLOCK_D + 0.34) / 2 - 0.05]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[RAIL_W - 0.2, 0.03]} />
        <meshBasicMaterial color={lit} toneMapped={false} />
      </mesh>
    </group>
  );
}

/** Wraps text to lines that fit `max` pixels wide. */
function wrap(ctx: CanvasRenderingContext2D, text: string, max: number): string[] {
  const out: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > max && line) {
      out.push(line);
      line = word;
    } else line = next;
  }
  if (line) out.push(line);
  return out;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** The chat as it looks on the screen: the question on the right, the answer so far on the left. */
function drawChat(canvas: HTMLCanvasElement, ask: string, words: Placed[], finished: boolean, palette: NextWordViewProps["palette"]) {
  const W = canvas.width;
  const H = canvas.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const family = getComputedStyle(document.body).fontFamily || "system-ui, sans-serif";
  ctx.fillStyle = "#0E1116";
  ctx.fillRect(0, 0, W, H);
  // Title bar
  ctx.fillStyle = "#171B22";
  ctx.fillRect(0, 0, W, 64);
  ctx.fillStyle = palette.muted;
  ctx.font = `600 30px ${family}`;
  ctx.textBaseline = "middle";
  ctx.fillText("Chat", 32, 33);
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(W - 40 - i * 30, 33, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  const pad = 28;
  const maxW = W * 0.7;
  ctx.font = `500 38px ${family}`;
  ctx.textBaseline = "top";
  const lh = 48;

  // The question, in a bubble on the right.
  const askLines = wrap(ctx, ask, maxW - pad * 2);
  const askW = Math.max(...askLines.map((l) => ctx.measureText(l).width)) + pad * 2;
  const askH = askLines.length * lh + pad * 1.4;
  const ax = W - 36 - askW;
  roundRect(ctx, ax, 96, askW, askH, 26);
  ctx.fillStyle = "#2B3340";
  ctx.fill();
  ctx.fillStyle = "#F2F2F2";
  askLines.forEach((l, i) => ctx.fillText(l, ax + pad, 96 + pad * 0.7 + i * lh));

  // The answer so far, in a bubble on the left: the chatbot's own words in the signal color.
  const top = 96 + askH + 34;
  ctx.font = `600 40px ${family}`;
  const space = ctx.measureText(" ").width;
  const lines: { word: Placed; x: number }[][] = [[]];
  let x = 0;
  for (const w of words) {
    const ww = ctx.measureText(w.word).width;
    if (x + ww > maxW - pad * 2 && x > 0) {
      lines.push([]);
      x = 0;
    }
    lines[lines.length - 1].push({ word: w, x });
    x += ww + space;
  }
  const lastLine = lines[lines.length - 1];
  const cursorX = lastLine.length ? lastLine[lastLine.length - 1].x + ctx.measureText(lastLine[lastLine.length - 1].word.word).width + space : 0;
  const bubbleW = Math.max(160, Math.min(maxW, Math.max(...lines.map((l) => (l.length ? l[l.length - 1].x + ctx.measureText(l[l.length - 1].word.word).width : 0))) + pad * 2 + (finished ? 0 : 30)));
  const bubbleH = lines.length * 52 + pad * 1.4;
  roundRect(ctx, 36, top, bubbleW, bubbleH, 26);
  ctx.fillStyle = "#1D2430";
  ctx.fill();
  lines.forEach((line, row) =>
    line.forEach(({ word, x: wx }) => {
      ctx.fillStyle = word.by === "auto" ? palette.signal : "#F2F2F2";
      ctx.fillText(word.word, 36 + pad + wx, top + pad * 0.7 + row * 52);
    })
  );
  if (!finished) {
    ctx.fillStyle = palette.muted;
    ctx.fillRect(36 + pad + cursorX, top + pad * 0.7 + (lines.length - 1) * 52 + 4, 16, 38);
  }
}

function Monitor({ ask, words, finished, palette }: { ask: string; words: Placed[]; finished: boolean; palette: NextWordViewProps["palette"] }) {
  const invalidate = useThree((s) => s.invalidate);
  const canvas = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 636;
    return c;
  }, []);
  const texture = useMemo(() => {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }, [canvas]);
  useEffect(() => () => texture.dispose(), [texture]);
  const key = `${ask}|${finished}|${words.map((w) => `${w.by}:${w.word}`).join(" ")}`;
  useEffect(() => {
    drawChat(canvas, ask, words, finished, palette);
    texture.needsUpdate = true;
    invalidate();
    // Redrawn when what's on the screen changes, not on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, palette, canvas, texture, invalidate]);
  const screenY = DESK_Y + 0.55 + SCREEN_H / 2;
  return (
    <group position={[MON_X, 0, MON_Z]} rotation={[0, 0.22, 0]}>
      {/* Foot and neck */}
      <RoundedBox args={[1.0, 0.04, 0.6]} radius={0.02} smoothness={2} position={[0, DESK_Y + 0.02, 0.05]}>
        <meshStandardMaterial {...M.aluminum} />
      </RoundedBox>
      <mesh position={[0, DESK_Y + 0.38, -0.08]}>
        <boxGeometry args={[0.16, 0.72, 0.06]} />
        <meshStandardMaterial {...M.aluminum} />
      </mesh>
      {/* Bezel and screen */}
      <RoundedBox args={[SCREEN_W + 0.16, SCREEN_H + 0.16, 0.08]} radius={0.04} smoothness={2} position={[0, screenY, 0]}>
        <meshStandardMaterial {...M.blackPlastic} />
      </RoundedBox>
      <mesh position={[0, screenY, 0.041]}>
        <planeGeometry args={[SCREEN_W, SCREEN_H]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
      {/* Chin light */}
      <mesh position={[0, screenY - SCREEN_H / 2 - 0.05, 0.041]}>
        <planeGeometry args={[0.06, 0.02]} />
        <meshBasicMaterial color={glow(palette.ok, 1.4)} toneMapped={false} />
      </mesh>
    </group>
  );
}

function Keyboard() {
  return (
    <group position={[MON_X + 0.25, DESK_Y, 0.75]} rotation={[0, 0.22, 0]}>
      <RoundedBox args={[2.3, 0.06, 0.72]} radius={0.02} smoothness={2} position={[0, 0.03, 0]}>
        <meshStandardMaterial {...M.aluminum} />
      </RoundedBox>
      {/* The key field, as one dark inset */}
      <mesh position={[0, 0.062, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.14, 0.6]} />
        <meshStandardMaterial {...M.blackPlastic} />
      </mesh>
      {/* Space bar */}
      <mesh position={[0, 0.066, 0.2]}>
        <boxGeometry args={[0.8, 0.01, 0.1]} />
        <meshStandardMaterial color="#2A2C31" roughness={0.6} />
      </mesh>
      {/* Mouse */}
      <RoundedBox args={[0.22, 0.08, 0.34]} radius={0.04} smoothness={3} position={[1.5, 0.04, 0.05]}>
        <meshStandardMaterial {...M.whitePlastic} />
      </RoundedBox>
    </group>
  );
}

/** A desk lamp in the back corner: the scene's warm light. */
function Lamp() {
  return (
    <group position={[DESK_W / 2 - 0.65, DESK_Y, DESK_Z - DESK_D / 2 + 0.6]} rotation={[0, -0.6, 0]}>
      <mesh position={[0, 0.03, 0]}>
        <cylinderGeometry args={[0.28, 0.32, 0.06, 28]} />
        <meshStandardMaterial {...M.darkMetal} />
      </mesh>
      <mesh position={[0, 0.85, 0]} rotation={[0, 0, -0.12]}>
        <cylinderGeometry args={[0.025, 0.025, 1.7, 10]} />
        <meshStandardMaterial {...M.steel} />
      </mesh>
      <mesh position={[-0.35, 1.68, 0]} rotation={[0, 0, Math.PI / 2 - 0.5]}>
        <cylinderGeometry args={[0.022, 0.022, 0.9, 10]} />
        <meshStandardMaterial {...M.steel} />
      </mesh>
      <group position={[-0.74, 1.86, 0]} rotation={[0, 0, 0.6]}>
        <mesh>
          <coneGeometry args={[0.26, 0.34, 28, 1, true]} />
          <meshStandardMaterial color="#C9C2B4" roughness={0.5} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, -0.12, 0]}>
          <sphereGeometry args={[0.09, 16, 12]} />
          <meshBasicMaterial color={glow("#FFD9A0", 2)} toneMapped={false} />
        </mesh>
        <pointLight position={[0, -0.3, 0]} color="#FFD9A0" intensity={5} distance={7} decay={2} />
      </group>
    </group>
  );
}

function Mug() {
  return (
    <group position={[MON_X - 1.85, DESK_Y, 0.55]}>
      <mesh position={[0, 0.2, 0]}>
        <cylinderGeometry args={[0.16, 0.15, 0.4, 24, 1, true]} />
        <meshStandardMaterial color="#D6D5D0" roughness={0.4} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.01, 0]}>
        <cylinderGeometry args={[0.15, 0.15, 0.02, 24]} />
        <meshStandardMaterial color="#D6D5D0" roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.34, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.15, 24]} />
        <meshStandardMaterial color="#3B2414" roughness={0.3} />
      </mesh>
      <mesh position={[0.17, 0.2, 0]}>
        <torusGeometry args={[0.08, 0.022, 8, 18, Math.PI]} />
        <meshStandardMaterial color="#D6D5D0" roughness={0.4} />
      </mesh>
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * The answer's tiles
 * ------------------------------------------------------------------------- */

function WordBlock({
  word,
  x,
  width,
  color,
  ink,
  reducedMotion,
}: {
  word: string;
  x: number;
  width: number;
  color: string;
  ink: string;
  reducedMotion: boolean;
}) {
  const ref = useRef<THREE.Group>(null);
  // The word printed on the front face: shared per word, released on unmount.
  const print = useMemo(() => wordPrint(word, ink), [word, ink]);
  useEffect(() => holdWordPrint(word, ink), [word, ink]);
  // Fit the print inside the face without stretching it.
  const maxW = Math.max(0.1, width - 0.14);
  const maxH = BLOCK_H * 0.52;
  const printH = Math.min(maxH, maxW / print.aspect);
  const printW = printH * print.aspect;
  const t = useRef(reducedMotion ? 1 : 0);
  // Starts above the desk and drops in once.
  const [startY] = useState(reducedMotion ? 0 : 2.2);
  useFrame((state, delta) => {
    const g = ref.current;
    if (!g) return;
    if (t.current >= 1) {
      g.position.y = 0;
      return;
    }
    state.invalidate();
    t.current = Math.min(1, t.current + delta / 0.5);
    // A little bounce as it lands.
    const e = t.current;
    const fall = 1 - e * e;
    const bounce = e > 0.7 ? Math.sin(((e - 0.7) / 0.3) * Math.PI) * 0.07 : 0;
    g.position.y = fall * 2.2 + bounce;
  });
  return (
    <group position={[x, DESK_Y + RAIL_H, ROW_Z]}>
      <group ref={ref} position={[0, startY, 0]}>
        <RoundedBox args={[width, BLOCK_H, BLOCK_D]} radius={0.07} smoothness={3} position={[0, BLOCK_H / 2, 0]}>
          <meshStandardMaterial color={color} roughness={0.4} metalness={0.05} />
        </RoundedBox>
        <mesh position={[0, BLOCK_H / 2, BLOCK_D / 2 + 0.002]}>
          <planeGeometry args={[printW, printH]} />
          <meshStandardMaterial map={print.texture} transparent roughness={0.6} depthWrite={false} polygonOffset polygonOffsetFactor={-1} />
        </mesh>
      </group>
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * The candidates: bars rising out of slots in the desk
 * ------------------------------------------------------------------------- */

/** How wide a bar is, and how thick the lit line around its top edge is. */
const BAR_W = 0.95;
const RIM = 0.028;
// The four strips of the rim, lying flat on the top face: [x, z, width, depth].
const RIM_STRIPS: [number, number, number, number][] = [
  [0, BAR_W / 2 - RIM / 2, BAR_W, RIM],
  [0, -(BAR_W / 2 - RIM / 2), BAR_W, RIM],
  [BAR_W / 2 - RIM / 2, 0, RIM, BAR_W - RIM * 2],
  [-(BAR_W / 2 - RIM / 2), 0, RIM, BAR_W - RIM * 2],
];

/** The slot a bar rises out of: a dark plate set into the desk with a steel lip. */
function Slot({ x }: { x: number }) {
  return (
    <group position={[x, DESK_Y, BAR_Z]}>
      <mesh position={[0, 0.006, 0]}>
        <boxGeometry args={[BAR_W + 0.2, 0.012, BAR_W + 0.2]} />
        <meshStandardMaterial {...M.steel} />
      </mesh>
      <mesh position={[0, 0.013, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[BAR_W + 0.08, BAR_W + 0.08]} />
        <meshStandardMaterial {...M.blackPlastic} />
      </mesh>
    </group>
  );
}

function Bar({
  x,
  height,
  color,
  reducedMotion,
  onPick,
}: {
  x: number;
  height: number;
  color: string;
  reducedMotion: boolean;
  onPick: () => void;
}) {
  const ref = useRef<THREE.Group>(null);
  const goal = useRef(height);
  useEffect(() => {
    goal.current = height;
  }, [height]);
  // Grows from the desk once; after that it eases to each new height.
  const [initial] = useState(reducedMotion ? height : 0.001);
  const [hover, setHover] = useState(false);
  // The cursor follows the hover state from here, not from the pointer events,
  // so a bar that's replaced while hovered (every pick swaps the bars) puts the
  // cursor back when it unmounts.
  useEffect(() => {
    if (!hover) return;
    setCursor(true);
    return () => setCursor(false);
  }, [hover]);
  useFrame((state, delta) => {
    const g = ref.current;
    if (!g) return;
    if (reducedMotion) {
      g.scale.y = goal.current;
      return;
    }
    const k = 1 - Math.exp(-delta * 6);
    g.scale.y += (goal.current - g.scale.y) * k;
    if (Math.abs(goal.current - g.scale.y) > 1e-3) state.invalidate();
  });
  // The rim is lit but stays under the strength that blooms, so a tall bar
  // doesn't smear into a white streak. Hover brightens it a little.
  const rim = useMemo(() => glow(color, hover ? 1.6 : 1.3), [color, hover]);
  return (
    <group position={[x, DESK_Y + 0.013, BAR_Z]}>
      <group ref={ref} scale={[1, initial, 1]}>
        <mesh
          position={[0, 0.5, 0]}
          onClick={(e: ThreeEvent<MouseEvent>) => {
            // A drag to turn the camera isn't a pick.
            if (e.delta > 6) return;
            e.stopPropagation();
            onPick();
          }}
          onPointerOver={(e: ThreeEvent<PointerEvent>) => {
            e.stopPropagation();
            setHover(true);
          }}
          onPointerOut={() => setHover(false)}
        >
          <boxGeometry args={[BAR_W, 1, BAR_W]} />
          {/* A plain matte body: no clearcoat, so the studio lights don't streak across it. */}
          <meshStandardMaterial
            color={color}
            roughness={0.55}
            metalness={0}
            emissive={color}
            emissiveIntensity={hover ? 0.4 : 0.14}
            transparent
            opacity={0.88}
          />
        </mesh>
        {/* A thin lit rim around the top edge, in place of a glowing cap. */}
        {RIM_STRIPS.map(([rx, rz, w, d], i) => (
          <mesh key={i} position={[rx, 1.001, rz]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[w, d]} />
            <meshBasicMaterial color={rim} toneMapped={false} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
