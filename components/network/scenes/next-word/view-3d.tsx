"use client";

// What comes next, in 3D: the answer is a row of word blocks on a platform at
// the front, each one dropping into place as it's picked. Behind it, the
// candidates for the next word rise from the floor as bars, as tall as they
// are likely. Tap a bar to pick that word. Each block has its word printed on
// its face. The question and the answer so far are also in the side panel,
// where the words are buttons.

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { RoundedBox, Grid } from "@react-three/drei";
import * as THREE from "three";
import { Pill3D, Stage3D, type SceneLabel, StageFloor } from "../stage-3d";
import { M, glow } from "../kit";
import { percent } from "./model";
import { EXAMPLE_NOTE } from "./view-flat";
import { COPY } from "./copy";
import { holdWordPrint, wordPrint } from "./word-texture";
import type { NextWordViewProps } from "./index";

// The answer is built at the front; the choices rise behind it.
const ROW_Z = 2.3;
const PLATFORM_TOP = 0.4;
// Short enough that both ends are inside the frame at the default camera,
// on a wide stage and on a phone.
const PLATFORM_W = 10;
const PLATFORM_D = 1.8;
// The longest answer is scaled to fit inside the platform, with a margin.
const ROW_MAX = PLATFORM_W - 0.8;
const BLOCK_H = 0.7;
const BAR_Z = -1.4;
const BAR_GAP = 1.75;
const BAR_SCALE = 4;

const blockWidth = (word: string) => 0.5 + word.length * 0.16;

function setCursor(on: boolean) {
  document.body.style.cursor = on ? "pointer" : "";
}

export default function NextWord3D({ prompt, words, options, shaped, finished, palette, reducedMotion, onPick, onTrim }: NextWordViewProps) {
  // Never leave the pointer cursor behind when the view goes away.
  useEffect(() => () => setCursor(false), []);

  // Lay the sentence out left to right, shrinking it if it gets long.
  const widths = words.map((w) => blockWidth(w.word));
  const gap = 0.16;
  const total = widths.reduce((s, w) => s + w, 0) + gap * Math.max(0, widths.length - 1);
  const fit = Math.min(1, ROW_MAX / Math.max(total, 0.001));
  // Each block's center: where the row starts, plus every block and gap before it.
  const slots = widths.map((w, i) => {
    const before = widths.slice(0, i).reduce((s, v) => s + v + gap, 0);
    return (-total * fit) / 2 + (before + w / 2) * fit;
  });

  // One bar per word the demo follows. Their odds add up to 1.
  const bars = options.map((o, i) => ({ key: `w${i}`, word: o.word, p: shaped.named[i], index: i }));
  const barX = (i: number) => (i - (bars.length - 1) / 2) * BAR_GAP;
  const barH = (p: number) => 0.12 + p * BAR_SCALE;

  // Words are printed on the blocks themselves; only the bars carry pills.
  const labels: SceneLabel[] = [
    ...bars.map((b, i) => ({
      id: `bar-${words.length}-${b.key}`,
      position: [barX(i), barH(b.p) + 0.42, BAR_Z],
      content: (
        <span className="block text-center">
          <Pill3D color={palette.text} border={palette.signal} size={12}>
            {b.word}
          </Pill3D>
          <span
            className="mt-0.5 block rounded px-1.5 py-0.5 text-[11px] font-semibold tabular-nums"
            style={{ background: "rgba(0,0,0,0.66)", color: palette.muted }}
          >
            {percent(b.p)}
          </span>
        </span>
      ),
    })),
    // On the floor in front of the platform: the question, so it's on the
    // stage at every screen size, and the note about the numbers.
    {
      id: "note",
      position: [0, 0, ROW_Z + 1.9],
      content: (
        <span className="block text-center">
          <Pill3D color={palette.text} size={11}>
            {COPY.stage.asked(prompt.ask)}
          </Pill3D>
          <span
            className="mx-auto mt-0.5 block w-fit whitespace-nowrap rounded px-1.5 py-0.5 text-[10px] font-semibold"
            style={{ background: "rgba(0,0,0,0.66)", color: palette.muted }}
          >
            {finished ? COPY.stage.done : EXAMPLE_NOTE}
          </span>
        </span>
      ),
    },
  ];
  if (!words.length) {
    labels.push({
      id: "empty",
      position: [0, PLATFORM_TOP + 0.35, ROW_Z],
      content: (
        <Pill3D color={palette.muted} size={11}>
          {COPY.stage.empty}
        </Pill3D>
      ),
    });
  }

  return (
    <Stage3D
      palette={palette}
      label={COPY.stage.label(words.length, options.length)}
      camera={[0, 6.2, 11.5]}
      target={[0, 1.2, -0.2]}
      fov={40}
      minDistance={7}
      maxDistance={22}
      maxPolar={1.45}
      labels={labels}
      shadow={{ y: 0, size: 22, opacity: 0.5 }}
    >
      <StageFloor radius={10} color={palette.panel} y={0} />
      <Grid position={[0, 0.004, 0]} args={[20, 20]} cellSize={1} cellThickness={0.6} cellColor={palette.line} sectionSize={4} sectionThickness={1} sectionColor={palette.line} fadeDistance={11} fadeStrength={1.6} followCamera={false} />

      {/* The stage the answer is built on */}
      <RoundedBox args={[PLATFORM_W, PLATFORM_TOP, PLATFORM_D]} radius={0.08} position={[0, PLATFORM_TOP / 2, ROW_Z]}>
        <meshStandardMaterial color={palette.raised} roughness={0.6} metalness={0.15} />
      </RoundedBox>
      {/* A thin lit line along the front edge: lit, but under the strength that blooms. */}
      <mesh position={[0, PLATFORM_TOP + 0.002, ROW_Z + PLATFORM_D / 2 - 0.04]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[PLATFORM_W - 0.2, 0.035]} />
        <meshBasicMaterial color={glow(palette.signal, 1.5)} toneMapped={false} />
      </mesh>
      <PlatformEdge color={palette.signal} />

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
          onTap={onTrim ? () => onTrim(i) : undefined}
        />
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

/**
 * A quiet light along the platform's base and its back edge, so the stage
 * reads as a lit object without competing with the front strip.
 */
function PlatformEdge({ color }: { color: string }) {
  const soft = useMemo(() => glow(color, 1.25), [color]);
  const W = PLATFORM_W;
  const D = PLATFORM_D;
  return (
    <group position={[0, 0, ROW_Z]}>
      {/* Base line, where the platform meets the floor */}
      {[-1, 1].map((s) => (
        <mesh key={`z${s}`} position={[0, 0.012, s * (D / 2 + 0.012)]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[W - 0.1, 0.022]} />
          <meshBasicMaterial color={soft} toneMapped={false} transparent opacity={s > 0 ? 0.7 : 0.4} />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={`x${s}`} position={[s * (W / 2 + 0.012), 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.022, D - 0.1]} />
          <meshBasicMaterial color={soft} toneMapped={false} transparent opacity={0.4} />
        </mesh>
      ))}
      {/* Back top edge */}
      <mesh position={[0, PLATFORM_TOP + 0.002, -D / 2 + 0.06]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[W - 0.2, 0.02]} />
        <meshBasicMaterial color={soft} toneMapped={false} transparent opacity={0.35} />
      </mesh>
    </group>
  );
}

function WordBlock({
  word,
  x,
  width,
  color,
  ink,
  reducedMotion,
  onTap,
}: {
  word: string;
  x: number;
  width: number;
  color: string;
  ink: string;
  reducedMotion: boolean;
  /** Take the answer back to just before this word. */
  onTap?: () => void;
}) {
  const [hover, setHover] = useState(false);
  useEffect(() => {
    if (!onTap) return;
    setCursor(hover);
    return () => setCursor(false);
  }, [hover, onTap]);
  const ref = useRef<THREE.Group>(null);
  // The word printed on the front face: shared per word, released on unmount.
  const print = useMemo(() => wordPrint(word, ink), [word, ink]);
  useEffect(() => holdWordPrint(word, ink), [word, ink]);
  // Fit the print inside the face without stretching it.
  const maxW = Math.max(0.1, width - 0.16);
  const maxH = BLOCK_H * 0.52;
  const printH = Math.min(maxH, maxW / print.aspect);
  const printW = printH * print.aspect;
  const t = useRef(reducedMotion ? 1 : 0);
  // Starts above the stage and drops in once.
  const [startY] = useState(reducedMotion ? 0 : 2.4);
  useFrame((_, delta) => {
    const g = ref.current;
    if (!g) return;
    if (t.current >= 1) {
      g.position.y = 0;
      return;
    }
    t.current = Math.min(1, t.current + delta / 0.5);
    // A little bounce as it lands.
    const e = t.current;
    const fall = 1 - e * e;
    const bounce = e > 0.7 ? Math.sin(((e - 0.7) / 0.3) * Math.PI) * 0.08 : 0;
    g.position.y = fall * 2.4 + bounce;
  });
  return (
    <group position={[x, PLATFORM_TOP, ROW_Z]}>
      <group ref={ref} position={[0, startY, 0]}>
        <RoundedBox
          args={[width, BLOCK_H, 0.8]}
          radius={0.08}
          position={[0, BLOCK_H / 2, 0]}
          onClick={
            onTap
              ? (e: ThreeEvent<MouseEvent>) => {
                  if (e.delta > 6) return;
                  e.stopPropagation();
                  onTap();
                }
              : undefined
          }
          onPointerOver={
            onTap
              ? (e: ThreeEvent<PointerEvent>) => {
                  e.stopPropagation();
                  setHover(true);
                }
              : undefined
          }
          onPointerOut={onTap ? () => setHover(false) : undefined}
        >
          <meshStandardMaterial
            color={color}
            roughness={0.4}
            metalness={0.05}
            emissive={hover ? color : "#000000"}
            emissiveIntensity={hover ? 0.25 : 0}
          />
        </RoundedBox>
        <mesh position={[0, BLOCK_H / 2, 0.402]}>
          <planeGeometry args={[printW, printH]} />
          <meshStandardMaterial map={print.texture} transparent roughness={0.6} depthWrite={false} polygonOffset polygonOffsetFactor={-1} />
        </mesh>
      </group>
    </group>
  );
}

/** How wide a bar is, and how thick the lit line around its top edge is. */
const BAR_W = 1.1;
const RIM = 0.03;
// The four strips of the rim, lying flat on the top face: [x, z, width, depth].
const RIM_STRIPS: [number, number, number, number][] = [
  [0, BAR_W / 2 - RIM / 2, BAR_W, RIM],
  [0, -(BAR_W / 2 - RIM / 2), BAR_W, RIM],
  [BAR_W / 2 - RIM / 2, 0, RIM, BAR_W - RIM * 2],
  [-(BAR_W / 2 - RIM / 2), 0, RIM, BAR_W - RIM * 2],
];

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
  // Grows from the floor once; after that it eases to each new height.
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
  useFrame((_, delta) => {
    const g = ref.current;
    if (!g) return;
    if (reducedMotion) {
      g.scale.y = goal.current;
      return;
    }
    const k = 1 - Math.exp(-delta * 6);
    g.scale.y += (goal.current - g.scale.y) * k;
  });
  // The rim is lit but stays under the strength that blooms, so a tall bar
  // doesn't smear into a white streak. Hover brightens it a little.
  const rim = useMemo(() => glow(color, hover ? 1.6 : 1.3), [color, hover]);
  return (
    <group position={[x, 0, BAR_Z]}>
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
            opacity={0.86}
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
      {/* A footprint ring so short bars are still easy to find and tap. */}
      <mesh position={[0, 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.78, 0.84, 40]} />
        <meshBasicMaterial color={glow(color, 1.3)} toneMapped={false} transparent opacity={0.7} />
      </mesh>
    </group>
  );
}
