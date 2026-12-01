"use client";

// What comes next, in 3D: the answer is a row of word blocks on a stage at the
// back, each one dropping into place as it's picked. In front, the candidates
// for the next word rise from the floor as bars, as tall as they are likely.
// Tap a bar to pick that word. Each block has its word printed on its face.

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
const BLOCK_H = 0.7;
const BAR_Z = -1.4;
const BAR_GAP = 1.75;
const BAR_SCALE = 4;

const blockWidth = (word: string) => 0.5 + word.length * 0.16;

function setCursor(on: boolean) {
  document.body.style.cursor = on ? "pointer" : "";
}

export default function NextWord3D({ words, options, shaped, finished, palette, reducedMotion, onPick, onTrim }: NextWordViewProps) {
  // Never leave the pointer cursor behind when the view goes away.
  useEffect(() => () => setCursor(false), []);

  // Lay the sentence out left to right, shrinking it if it gets long.
  const widths = words.map((w) => blockWidth(w.word));
  const gap = 0.16;
  const total = widths.reduce((s, w) => s + w, 0) + gap * Math.max(0, widths.length - 1);
  const fit = Math.min(1, 11.4 / Math.max(total, 0.001));
  // Each block's center: where the row starts, plus every block and gap before it.
  const slots = widths.map((w, i) => {
    const before = widths.slice(0, i).reduce((s, v) => s + v + gap, 0);
    return (-total * fit) / 2 + (before + w / 2) * fit;
  });

  const bars = [
    ...options.map((o, i) => ({ key: `w${i}`, word: o.word, p: shaped.named[i], index: i as number | null })),
    ...(shaped.other > 0.0005 ? [{ key: "other", word: COPY.bars.other as string, p: shaped.other, index: null as number | null }] : []),
  ];
  const barX = (i: number) => (i - (bars.length - 1) / 2) * BAR_GAP;
  const barH = (p: number) => 0.12 + p * BAR_SCALE;

  // Words are printed on the blocks themselves; only the bars carry pills.
  const labels: SceneLabel[] = [
    ...bars.map((b, i) => ({
      id: `bar-${words.length}-${b.key}`,
      position: [barX(i), barH(b.p) + 0.42, BAR_Z],
      content: (
        <span className="block text-center">
          <Pill3D color={b.index === null ? palette.muted : palette.text} border={b.index === null ? undefined : palette.signal} size={12}>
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
    {
      id: "note",
      position: [0, 0, ROW_Z + 1.45],
      content: (
        <Pill3D color={palette.muted} size={10}>
          {finished ? COPY.stage.done : EXAMPLE_NOTE}
        </Pill3D>
      ),
    },
  ];
  if (!words.length) {
    labels.push({
      id: "empty",
      position: [-4.2, PLATFORM_TOP + 0.35, ROW_Z],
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
      <RoundedBox args={[12.4, PLATFORM_TOP, 1.8]} radius={0.08} position={[0, PLATFORM_TOP / 2, ROW_Z]}>
        <meshStandardMaterial color={palette.raised} roughness={0.6} metalness={0.15} />
      </RoundedBox>
      <mesh position={[0, PLATFORM_TOP + 0.002, ROW_Z + 0.86]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[12.2, 0.05]} />
        <meshBasicMaterial color={glow(palette.signal, 1.8)} toneMapped={false} />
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

      {bars.map((b, i) => {
        const index = b.index;
        return (
          <Bar
            key={`${words.length}-${b.key}`}
            x={barX(i)}
            height={barH(b.p)}
            color={index === null ? palette.line : palette.signal}
            reducedMotion={reducedMotion}
            onPick={index === null ? undefined : () => onPick(index)}
          />
        );
      })}
    </Stage3D>
  );
}

/**
 * A quiet light along the platform's base and its back edge, so the stage
 * reads as a lit object without competing with the front strip.
 */
function PlatformEdge({ color }: { color: string }) {
  const soft = useMemo(() => glow(color, 1.25), [color]);
  const W = 12.4;
  const D = 1.8;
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
  onPick?: () => void;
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
  const clickable = !!onPick;
  return (
    <group position={[x, 0, BAR_Z]}>
      <group ref={ref} scale={[1, initial, 1]}>
        <mesh
          position={[0, 0.5, 0]}
          onClick={
            clickable
              ? (e: ThreeEvent<MouseEvent>) => {
                  if (e.delta > 6) return;
                  e.stopPropagation();
                  onPick?.();
                }
              : undefined
          }
          onPointerOver={
            clickable
              ? (e: ThreeEvent<PointerEvent>) => {
                  e.stopPropagation();
                  setHover(true);
                }
              : undefined
          }
          onPointerOut={clickable ? () => setHover(false) : undefined}
        >
          <boxGeometry args={[1.1, 1, 1.1]} />
          <meshPhysicalMaterial
            color={color}
            roughness={0.18}
            metalness={0}
            clearcoat={1}
            clearcoatRoughness={0.15}
            emissive={color}
            emissiveIntensity={clickable ? (hover ? 0.6 : 0.22) : 0}
            transparent
            opacity={clickable ? 0.82 : 0.45}
          />
        </mesh>
        <mesh position={[0, 1.001, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.1, 1.1]} />
          <meshBasicMaterial color={clickable ? glow(color, hover ? 2.6 : 1.9) : "#000"} toneMapped={false} transparent opacity={clickable ? 1 : 0} />
        </mesh>
      </group>
      {/* A footprint ring so short bars are still easy to find and tap. */}
      <mesh position={[0, 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.78, 0.84, 40]} />
        <meshBasicMaterial color={clickable ? glow(color, 1.6) : color} toneMapped={false} transparent opacity={clickable ? 0.85 : 0.35} />
      </mesh>
    </group>
  );
}
