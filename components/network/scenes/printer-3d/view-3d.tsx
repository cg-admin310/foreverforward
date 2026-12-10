"use client";

// The printer in 3D, on a workbench in the corner of a maker space, in view
// from the first second. Before printing, the part shows as a glowing preview
// above the bed (the bed slid forward, the gantry parked up out of the way):
// a turning model first, then sliced, with its layers pulled apart, the
// picked layer's path drawn on top, a handle on a rail beside it to drag
// through the layers, and the same layer drawn on the printer's own screen.
// Printing, the bed-slinger builds it: the bed slides front to back on its
// rods, the head slides side to side on a belt, and two lead screws lift the
// gantry one layer at a time while the nozzle traces the path. The head, the
// bed, the spool and the control screen can each be tapped to find out what
// they do.

import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { Line, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { M, glow } from "../kit";
import { Pill3D, Stage3D, type SceneLabel } from "../stage-3d";
import { COPY } from "./copy";
import { useStageDrag } from "./drag";
import { MakerCorner } from "./maker-corner";
import {
  ARCH_SUPPORT_X,
  BED_C,
  NOZZLE_C,
  ROOM_C,
  SAG_MM,
  archUnderside,
  pathProgress,
  signedArea,
  type Band,
  type PartId,
  type Pt,
  type Toolpath,
} from "./model";
import type { PrinterViewProps } from "./index";
import { bandColor, type PrinterLook } from "./look";

type V3 = [number, number, number];
type Palette = PrinterViewProps["palette"];

/** Scene units per millimeter on the printer. */
const U = 0.02;
const BED_TOP = 1.56;
const BEAM_Z = -0.75;
const UPRIGHT_X = 3.0;
const FRAME_TOP = 7.12;
const SPOOL: V3 = [3.85, 5.4, BEAM_Z];
const SPOOL_R = 1.5;
const PARK_X = -80;
/** Before printing, the bed slides this far forward and the gantry parks this high (mm), to make room for the preview. */
const PREVIEW_BED = 1.5;
const PREVIEW_PARK_Z = 170;
/** The preview hovers this far over the bed; its widest side and its height (layers together) fit these. */
const PREVIEW_LIFT = 0.1;
const PREVIEW_BASE = BED_TOP + PREVIEW_LIFT;
const PREVIEW_W = 3.9;
const PREVIEW_H = 2.2;
/** How far the slices pull apart, in all: under the parked nozzle at the top. */
const PREVIEW_GAPS = 0.85;
/** Where the two Z lead screws stand: beside the bed, in front of each upright. */
const Z_SCREWS: [number, number][] = [
  [-2.68, -0.1],
  [2.68, -0.1],
];
/** The filament guide at the spool end of the top bar, where the feed tube starts. */
const GUIDE: V3 = [3.0, FRAME_TOP + 0.34, BEAM_Z];
/** Where the head's wire loom meets the frame: the top of the left upright. */
const LOOM: V3 = [-UPRIGHT_X + 0.15, FRAME_TOP + 0.24, BEAM_Z - 0.3];
/** The bare filament between the spool and the guide. */
const FEED: V3[] = [
  [3.6, SPOOL[1] + SPOOL_R - 0.18, BEAM_Z - 0.25],
  [GUIDE[0] + 0.17, GUIDE[1] + 0.02, GUIDE[2]],
];
const CONTROL_BOX: V3 = [2.95, 0, 2.8];
const BRASS = { color: "#C9A246", metalness: 0.9, roughness: 0.3 } as const;
const RUBBER = { color: "#131313", metalness: 0, roughness: 0.96 } as const;
/** The color of hot metal and melted plastic at the nozzle tip. */
const HOT = "#FF7A2A";

function setCursor(value: string) {
  document.body.style.cursor = value;
}

/** A glowing version of a color, remade only when the color or its strength changes. */
function useGlow(color: string, strength: number): THREE.Color {
  return useMemo(() => glow(color, strength), [color, strength]);
}

/** The build sheet's color: between the stage's raised surfaces and its background. */
function useSheetColor(palette: Palette): string {
  return useMemo(
    () => `#${new THREE.Color(palette.raised).lerp(new THREE.Color(palette.bg), 0.25).getHexString()}`,
    [palette.raised, palette.bg]
  );
}

/**
 * Two-tone stripes for small repeated detail: teeth on a drive belt (along
 * `u`) or the thread on a lead screw (along `v`, slanted a little).
 */
function useStripes(a: string, b: string, along: "u" | "v", repeat: number, slant = 0): THREE.CanvasTexture {
  const tex = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 16;
    canvas.height = 16;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = a;
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = b;
      if (along === "u") ctx.fillRect(0, 0, 8, 16);
      else ctx.fillRect(0, 0, 16, 8);
    }
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if (along === "u") t.repeat.set(repeat, 1);
    else t.repeat.set(1, repeat);
    t.rotation = slant;
    return t;
  }, [a, b, along, repeat, slant]);
  useEffect(() => () => tex.dispose(), [tex]);
  return tex;
}

/* ----------------------------------------------------------------------------
 * Geometry: each slice of the part, built from its outlines
 * ------------------------------------------------------------------------- */

/** Extrudes an outline (with holes) from z0 to z1, in mm. Part x, y, z map to scene x, z-up, toward the viewer. */
function prism(out: number[], outer: Pt[], holes: Pt[][], z0: number, z1: number) {
  const o = signedArea(outer) < 0 ? [...outer].reverse() : outer;
  const hs = holes.map((h) => (signedArea(h) > 0 ? [...h].reverse() : h));
  const v = (p: Pt, z: number) => out.push(p[0], z, -p[1]);
  const tris = THREE.ShapeUtils.triangulateShape(
    o.map(([x, y]) => new THREE.Vector2(x, y)),
    hs.map((h) => h.map(([x, y]) => new THREE.Vector2(x, y)))
  );
  const all = [...o, ...hs.flat()];
  for (const t of tris) {
    const a = all[t[0]];
    let b = all[t[1]];
    let c = all[t[2]];
    if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0) [b, c] = [c, b];
    v(a, z1);
    v(b, z1);
    v(c, z1);
    v(a, z0);
    v(c, z0);
    v(b, z0);
  }
  for (const loop of [o, ...hs]) {
    for (let i = 0; i < loop.length; i++) {
      const a = loop[i];
      const b = loop[(i + 1) % loop.length];
      v(a, z0);
      v(b, z0);
      v(b, z1);
      v(a, z0);
      v(b, z1);
      v(a, z1);
    }
  }
}

const rectPts = (x0: number, y0: number, x1: number, y1: number): Pt[] => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];

function toGeometry(positions: number[]): THREE.BufferGeometry | null {
  if (!positions.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  g.computeVertexNormals();
  return g;
}

interface BandGeometry {
  body: THREE.BufferGeometry | null;
  risk: THREE.BufferGeometry | null;
  support: THREE.BufferGeometry | null;
}

/** One slice, in mm, with its bottom at y = 0. Drooped pieces drop when `drooped`. */
function buildBand(b: Band, drooped: boolean): BandGeometry {
  const body: number[] = [];
  const risk: number[] = [];
  const support: number[] = [];
  for (const s of b.shapes) prism(body, s.outer, s.holes, s.z0 - b.z0, s.z1 - b.z0);
  for (const x of b.boxes) {
    const d = drooped ? x.drop : 0;
    prism(x.risk ? risk : body, rectPts(x.x0, x.y0, x.x1, x.y1), [], x.z0 - b.z0 - d, x.z1 - b.z0 - d);
  }
  for (const x of b.supports) prism(support, rectPts(x.x0, x.y0, x.x1, x.y1), [], x.z0 - b.z0, x.z1 - b.z0);
  return { body: toGeometry(body), risk: toGeometry(risk), support: toGeometry(support) };
}

function useBandGeometry(bands: Band[], drooped: boolean) {
  const geos = useMemo(() => bands.map((b) => buildBand(b, drooped)), [bands, drooped]);
  useEffect(
    () => () =>
      geos.forEach((g) => {
        g.body?.dispose();
        g.risk?.dispose();
        g.support?.dispose();
      }),
    [geos]
  );
  return geos;
}

/** Slightly darker every other slice, so layer lines read like they do on a real print. */
function useShades(color: string): [string, string] {
  return useMemo<[string, string]>(() => {
    const c = new THREE.Color(color);
    return [`#${c.getHexString()}`, `#${c.clone().multiplyScalar(0.84).getHexString()}`];
  }, [color]);
}

function SliceMesh({
  geo,
  color,
  riskColor,
  supportColor,
  ghost = false,
  holo,
}: {
  geo: BandGeometry;
  color: string;
  riskColor: string;
  supportColor: string;
  ghost?: boolean;
  /** Drawn as the glowing preview instead: one color, lit from inside, nothing marked yet. */
  holo?: { base: string; glow: THREE.Color };
}) {
  const mat = (c: string, rough: number) =>
    holo ? (
      <meshStandardMaterial key="holo" color={holo.base} emissive={holo.glow} roughness={0.35} metalness={0.1} />
    ) : ghost ? (
      <meshStandardMaterial key="ghost" color={c} transparent opacity={0.12} depthWrite={false} roughness={rough} />
    ) : (
      <meshStandardMaterial key="solid" color={c} roughness={rough} metalness={0.04} />
    );
  return (
    <>
      {geo.body && <mesh geometry={geo.body}>{mat(color, 0.5)}</mesh>}
      {geo.risk && <mesh geometry={geo.risk}>{mat(riskColor, 0.6)}</mesh>}
      {geo.support && <mesh geometry={geo.support}>{mat(supportColor, 0.8)}</mesh>}
    </>
  );
}

/* ----------------------------------------------------------------------------
 * Bendy tubes: the filament's feed tube and the head's wire loom. One end of
 * each rides the print head, so the tube is re-bent in place as the head
 * moves, with no new geometry or vectors made along the way.
 * ------------------------------------------------------------------------- */

const TUBE_STEPS = 32;
const TUBE_SIDES = 6;
const SIDE_COS = Array.from({ length: TUBE_SIDES }, (_, j) => Math.cos((j / TUBE_SIDES) * Math.PI * 2));
const SIDE_SIN = Array.from({ length: TUBE_SIDES }, (_, j) => Math.sin((j / TUBE_SIDES) * Math.PI * 2));

function makeTube(): THREE.BufferGeometry {
  const rings = TUBE_STEPS + 1;
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(rings * TUBE_SIDES * 3), 3));
  g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(rings * TUBE_SIDES * 3), 3));
  const index: number[] = [];
  for (let i = 0; i < TUBE_STEPS; i++) {
    for (let j = 0; j < TUBE_SIDES; j++) {
      const a = i * TUBE_SIDES + j;
      const b = i * TUBE_SIDES + ((j + 1) % TUBE_SIDES);
      // Wound so the faces look outward: around the ring first, then along the tube.
      index.push(a, b, a + TUBE_SIDES, b, b + TUBE_SIDES, a + TUBE_SIDES);
    }
  }
  g.setIndex(index);
  return g;
}

/** Writes the four control points of a cubic curve into `p`. */
function setCurve(
  p: Float32Array,
  x0: number,
  y0: number,
  z0: number,
  x1: number,
  y1: number,
  z1: number,
  x2: number,
  y2: number,
  z2: number,
  x3: number,
  y3: number,
  z3: number
) {
  p[0] = x0;
  p[1] = y0;
  p[2] = z0;
  p[3] = x1;
  p[4] = y1;
  p[5] = z1;
  p[6] = x2;
  p[7] = y2;
  p[8] = z2;
  p[9] = x3;
  p[10] = y3;
  p[11] = z3;
}

/** Bends a tube made by `makeTube` along the cubic curve in `p`. */
function bendTube(g: THREE.BufferGeometry, radius: number, p: Float32Array) {
  const position = g.getAttribute("position") as THREE.BufferAttribute;
  const normal = g.getAttribute("normal") as THREE.BufferAttribute;
  const pos = position.array as Float32Array;
  const nor = normal.array as Float32Array;
  let k = 0;
  for (let i = 0; i <= TUBE_STEPS; i++) {
    const t = i / TUBE_STEPS;
    const u = 1 - t;
    const b0 = u * u * u;
    const b1 = 3 * u * u * t;
    const b2 = 3 * u * t * t;
    const b3 = t * t * t;
    const x = b0 * p[0] + b1 * p[3] + b2 * p[6] + b3 * p[9];
    const y = b0 * p[1] + b1 * p[4] + b2 * p[7] + b3 * p[10];
    const z = b0 * p[2] + b1 * p[5] + b2 * p[8] + b3 * p[11];
    // Direction of travel along the curve.
    const d0 = 3 * u * u;
    const d1 = 6 * u * t;
    const d2 = 3 * t * t;
    let tx = d0 * (p[3] - p[0]) + d1 * (p[6] - p[3]) + d2 * (p[9] - p[6]);
    let ty = d0 * (p[4] - p[1]) + d1 * (p[7] - p[4]) + d2 * (p[10] - p[7]);
    let tz = d0 * (p[5] - p[2]) + d1 * (p[8] - p[5]) + d2 * (p[11] - p[8]);
    const tl = Math.hypot(tx, ty, tz) || 1;
    tx /= tl;
    ty /= tl;
    tz /= tl;
    // Two directions across the tube: travel × forward, then travel × that.
    // These curves never run straight at the viewer, so forward is a safe reference.
    let ax = ty;
    let ay = -tx;
    const al = Math.hypot(ax, ay) || 1;
    ax /= al;
    ay /= al;
    const bx = -tz * ay;
    const by = tz * ax;
    const bz = tx * ay - ty * ax;
    for (let j = 0; j < TUBE_SIDES; j++) {
      const nx = ax * SIDE_COS[j] + bx * SIDE_SIN[j];
      const ny = ay * SIDE_COS[j] + by * SIDE_SIN[j];
      const nz = bz * SIDE_SIN[j];
      pos[k] = x + nx * radius;
      pos[k + 1] = y + ny * radius;
      pos[k + 2] = z + nz * radius;
      nor[k] = nx;
      nor[k + 1] = ny;
      nor[k + 2] = nz;
      k += 3;
    }
  }
  position.needsUpdate = true;
  normal.needsUpdate = true;
}

/* ----------------------------------------------------------------------------
 * The view
 * ------------------------------------------------------------------------- */

/** The preview's size: one scale per part, so it doesn't jump when a setting changes. */
export interface PreviewFit {
  /** Scene units per millimeter. */
  scale: number;
  /** How far apart neighboring slices sit when sliced, in part millimeters. */
  gapMm: number;
  /** Where the layer rail stands, beside the part. */
  railX: number;
  /** The rail's height: the part with its slices pulled apart. */
  railH: number;
}

function previewFit(object: PrinterViewProps["object"], bands: number): PreviewFit {
  const scale = Math.min(PREVIEW_W / Math.max(object.size.w, object.size.d), PREVIEW_H / object.size.h);
  const gap = bands > 1 ? Math.min(0.045, PREVIEW_GAPS / (bands - 1)) : 0;
  return {
    scale,
    gapMm: gap / scale,
    railX: (object.size.w * scale) / 2 + 0.45,
    railH: object.size.h * scale + Math.max(0, bands - 1) * gap,
  };
}

export default function Printer3D(props: PrinterViewProps) {
  const { object, stage, palette, status, layer, layers, bands, failAt, progress, part, hoverPart, onPart } = props;
  const printing = stage === "printer";

  // The pointer may still be a hand or a grab when this view goes away.
  useEffect(() => () => setCursor(""), []);

  const fit = previewFit(object, bands.length);
  const knobY = PREVIEW_BASE + ((layer + 1) / layers) * fit.railH;

  const nozzle = printerTargets(props);
  const shown = status === "done" ? bands.length : status === "running" ? Math.floor(progress) : 0;
  const failed = failAt >= 0 && shown > failAt;

  const partPill = (id: PartId, quiet = false) => {
    const on = part === id || hoverPart === id;
    return (
      <Pill3D color={on ? palette.signal : quiet ? palette.muted : palette.text} border={on ? palette.signal : undefined}>
        {id === "spool" && props.look.unitLabel ? props.look.unitLabel : COPY.parts[id].label}
      </Pill3D>
    );
  };

  if (props.look.style === "enclosed") return <EnclosedPrinter {...props} fit={fit} nozzle={nozzle} failed={failed} partPill={partPill} />;

  const labels: SceneLabel[] = printing
    ? [
        { id: "spool", position: [SPOOL[0], SPOOL[1] + SPOOL_R + 0.45, SPOOL[2]], content: partPill("spool") },
        { id: "nozzle", position: [nozzle.x * U - 1.0, BED_TOP + nozzle.z * U + 0.35, 0.2], content: partPill("nozzle") },
        { id: "bed", position: [-2.0, BED_TOP + 0.05, 2.6 + nozzle.bed], content: partPill("bed", true) },
        { id: "screen", position: [CONTROL_BOX[0] + 0.25, 1.5, CONTROL_BOX[2]], content: partPill("screen", true) },
        ...(failed
          ? [
              {
                id: "sag",
                position: [0, BED_TOP + archUnderside(0) * U - 0.25, nozzle.bed + 0.6] as V3,
                content: (
                  <Pill3D color={palette.danger} border={palette.danger}>
                    {COPY.view.sagging}
                  </Pill3D>
                ),
              },
            ]
          : []),
      ]
    : stage === "sliced"
      ? [
          {
            id: "layer",
            position: [fit.railX, knobY, PREVIEW_BED],
            // Pushed to the right of the handle, however long the text is.
            content: (
              <div style={{ transform: "translateX(calc(50% + 18px))" }}>
                <Pill3D color={palette.signal} border={palette.signal}>
                  {COPY.view.layer(layer + 1, layers)}
                </Pill3D>
              </div>
            ),
          },
        ]
      : [
          {
            id: "preview",
            position: [0, PREVIEW_BASE + object.size.h * fit.scale + 0.5, PREVIEW_BED],
            content: (
              <Pill3D color={palette.muted} border={palette.line}>
                {COPY.view.preview}
              </Pill3D>
            ),
          },
        ];

  return (
    <Stage3D
      palette={palette}
      label={
        printing
          ? COPY.view.aria.stagePrinting(object.short)
          : stage === "sliced"
            ? COPY.view.aria.stageSliced(object.short, layers)
            : COPY.view.aria.stageModel(object.short)
      }
      camera={[5.6, 6.4, 11.2]}
      target={[0.3, 3.2, 0]}
      fov={38}
      minDistance={3.5}
      maxDistance={22}
      maxPolar={1.45}
      labels={labels}
      onMiss={() => {
        if (part) onPart(part);
      }}
      shadow={{ y: 0, size: 16, opacity: 0.5 }}
      animating={selfMoving(props)}
    >
      <MakerCorner />
      <PrinterRig {...props} fit={fit} />
    </Stage3D>
  );
}

/** The enclosed printer on its stage, with its own labels and a camera that takes in the taller cabinet. */
function EnclosedPrinter(
  props: PrinterViewProps & {
    fit: PreviewFit;
    nozzle: { x: number; z: number; bed: number };
    failed: boolean;
    partPill: (id: PartId, quiet?: boolean) => React.ReactNode;
  }
) {
  const { object, stage, palette, layer, layers, part, onPart, look, fit, nozzle, failed, partPill } = props;
  const printing = stage === "printer";
  const at = (id: Parameters<typeof enclosedLabelAt>[0], extra = 0) => enclosedLabelAt(id, look, nozzle, extra);
  const labels: SceneLabel[] = printing
    ? [
        { id: "spool", position: at("spool"), content: partPill("spool") },
        { id: "nozzle", position: at("nozzle"), content: partPill("nozzle") },
        { id: "bed", position: at("bed"), content: partPill("bed", true) },
        { id: "screen", position: at("screen"), content: partPill("screen", true) },
        ...(failed
          ? [
              {
                id: "sag",
                position: at("sag", archUnderside(0) * U),
                content: (
                  <Pill3D color={palette.danger} border={palette.danger}>
                    {COPY.view.sagging}
                  </Pill3D>
                ),
              },
            ]
          : []),
      ]
    : stage === "sliced"
      ? [
          {
            id: "layer",
            position: (() => {
              const p = at("layer", ((layer + 1) / layers) * fit.railH);
              return [fit.railX, p[1], p[2]] as V3;
            })(),
            content: (
              <div style={{ transform: "translateX(calc(50% + 18px))" }}>
                <Pill3D color={palette.signal} border={palette.signal}>
                  {COPY.view.layer(layer + 1, layers)}
                </Pill3D>
              </div>
            ),
          },
        ]
      : [
          {
            id: "preview",
            position: at("preview", object.size.h * fit.scale),
            content: (
              <Pill3D color={palette.muted} border={palette.line}>
                {COPY.view.preview}
              </Pill3D>
            ),
          },
        ];

  return (
    <Stage3D
      palette={palette}
      label={
        printing
          ? COPY.view.aria.stagePrinting(object.short)
          : stage === "sliced"
            ? COPY.view.aria.stageSliced(object.short, layers)
            : COPY.view.aria.stageModel(object.short)
      }
      camera={[6.6, 8.2, 14.2]}
      target={[0.2, 4.3, 0]}
      fov={38}
      minDistance={4}
      maxDistance={26}
      maxPolar={1.45}
      labels={labels}
      onMiss={() => {
        if (part) onPart(part);
      }}
      shadow={{ y: 0, size: 18, opacity: 0.5 }}
      animating={selfMoving(props)}
    >
      <MakerCorner />
      <EnclosedRig {...props} />
    </Stage3D>
  );
}

/**
 * Whether anything moves on its own: the model turning on its stand, or a
 * print. Otherwise the stage draws on demand, and the few things that ease
 * into place (the head parking, the slices pulling apart, the door) ask for
 * frames until they get there.
 */
function selfMoving({ stage, status, reducedMotion }: PrinterViewProps): boolean {
  return (stage === "model" && !reducedMotion) || (stage === "printer" && status === "running");
}

/**
 * Where the nozzle is right now, during a print. The scene re-renders only
 * when a new band starts; in between, the frame loop reads the live progress
 * and walks the nozzle along this band's path. If the live progress has
 * already moved on to a band the render hasn't caught up with, the head waits
 * at the end of this one.
 */
function liveTarget(props: PrinterViewProps, fallback: { x: number; z: number; bed: number }) {
  const { stage, status, bands, path, progress, live } = props;
  if (stage !== "printer" || status !== "running") return fallback;
  const band = Math.floor(progress);
  const cur = bands[Math.max(0, Math.min(bands.length - 1, band))];
  if (!cur) return fallback;
  const p = live.current ?? progress;
  const { at } = pathProgress(path, Math.floor(p) === band ? p - band : 1);
  return { x: at[0], z: cur.z1, bed: at[1] * U };
}

/** Where the nozzle and bed should be, in part millimeters (bed in scene units). */
function printerTargets({ stage, status, bands, progress, path, pathFrac, object }: PrinterViewProps) {
  // Before printing: bed forward and gantry up, out of the preview's way.
  if (stage !== "printer") return { x: PARK_X, z: PREVIEW_PARK_Z, bed: PREVIEW_BED };
  if (status === "running") {
    const cur = bands[Math.max(0, Math.min(bands.length - 1, Math.floor(progress)))];
    if (!cur) return { x: PARK_X, z: 20, bed: 0 };
    const { at } = pathProgress(path, pathFrac);
    return { x: at[0], z: cur.z1, bed: at[1] * U };
  }
  if (status === "done") return { x: 0, z: object.size.h + 30, bed: 1.3 };
  return { x: PARK_X, z: 20, bed: 0 };
}

/* ----------------------------------------------------------------------------
 * Before printing: the part as a preview above the bed
 * ------------------------------------------------------------------------- */

/** A soft column of light, brightest at the bed and fading upward. */
function useBeamFade(): THREE.CanvasTexture {
  const tex = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 4;
    canvas.height = 64;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      const g = ctx.createLinearGradient(0, 0, 0, 64);
      g.addColorStop(0, "#000000");
      g.addColorStop(1, "#FFFFFF");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 4, 64);
    }
    return new THREE.CanvasTexture(canvas);
  }, []);
  useEffect(() => () => tex.dispose(), [tex]);
  return tex;
}

/**
 * The part above the bed, in the bed's own frame (it rides along as the bed
 * slides). As a model it glows and turns slowly, with a line of light
 * scanning up it; sliced, it stops facing front, its layers pull apart and
 * the picked layer's path is drawn on top.
 */
function PreviewStand({
  object,
  stage,
  bands,
  selBand,
  layer,
  layers,
  path,
  palette,
  brand,
  reducedMotion,
  onLayer,
  fit,
}: PrinterViewProps & { fit: PreviewFit }) {
  const { scale, gapMm, railX, railH } = fit;
  const geos = useBandGeometry(bands, false);
  const [c0, c1] = useShades(brand.primary);
  const groups = useRef<(THREE.Group | null)[]>([]);
  const spin = useRef<THREE.Group>(null);
  const scan = useRef<THREE.Mesh>(null);
  const spread = useRef(stage === "sliced" ? 1 : 0);
  const sliced = stage === "sliced";
  const fade = useBeamFade();

  const holo = useMemo(
    () => ({
      base: `#${new THREE.Color(palette.signal).lerp(new THREE.Color(palette.bg), 0.5).getHexString()}`,
      glow: new THREE.Color(palette.signal).multiplyScalar(0.42),
    }),
    [palette.signal, palette.bg]
  );
  const ring = useGlow(palette.signal, 1.5);
  const beam = useGlow(palette.signal, 1.0);
  const radius = Math.min(2.25, Math.hypot(object.size.w * scale, object.size.d * scale) / 2 + 0.15);
  const solidH = object.size.h * scale;
  const beamH = (sliced ? railH : solidH) + 0.5;

  useFrame(({ clock, invalidate }, dt) => {
    const target = sliced ? 1 : 0;
    spread.current = reducedMotion ? target : THREE.MathUtils.damp(spread.current, target, 6, dt);
    // The stage may be drawing on demand: keep frames coming until the slices have settled.
    if (Math.abs(spread.current - target) > 0.002) invalidate();
    groups.current.forEach((g, i) => {
      if (g && bands[i]) g.position.y = bands[i].z0 + i * gapMm * spread.current;
    });
    // A slow turn as a model; sliced, it comes back to face front, beside its rail.
    const g = spin.current;
    if (g) {
      if (!sliced && !reducedMotion) g.rotation.y += dt * 0.35;
      else {
        const home = Math.round(g.rotation.y / (Math.PI * 2)) * Math.PI * 2;
        g.rotation.y = reducedMotion ? home : THREE.MathUtils.damp(g.rotation.y, home, 6, dt);
        if (Math.abs(g.rotation.y - home) > 0.002) invalidate();
      }
    }
    const sc = scan.current;
    if (sc) {
      sc.visible = !sliced && !reducedMotion;
      if (sc.visible) {
        const t = (clock.getElapsedTime() % 2.8) / 2.8;
        sc.position.y = -PREVIEW_LIFT + 0.02 + t * (solidH + 0.3);
        (sc.material as THREE.MeshBasicMaterial).opacity = 0.55 * Math.sin(Math.PI * t);
      }
    }
  });

  return (
    <group position={[0, PREVIEW_BASE, 0]}>
      {/* The ring of light on the bed it's projected from, and a soft column up from it */}
      <mesh position={[0, -PREVIEW_LIFT + 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[radius - 0.05, radius, 64]} />
        <meshBasicMaterial color={ring} toneMapped={false} />
      </mesh>
      <mesh position={[0, -PREVIEW_LIFT + 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[radius, 48]} />
        <meshBasicMaterial color={beam} transparent opacity={0.1} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh position={[0, -PREVIEW_LIFT + beamH / 2, 0]}>
        <cylinderGeometry args={[radius, radius, beamH, 48, 1, true]} />
        <meshBasicMaterial
          color={beam}
          alphaMap={fade}
          transparent
          opacity={sliced ? 0.08 : 0.16}
          depthWrite={false}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
      <mesh ref={scan} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <ringGeometry args={[radius * 0.15, radius - 0.02, 48]} />
        <meshBasicMaterial color={ring} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>

      <group ref={spin}>
        <group scale={scale}>
          {bands.map((b, i) => {
            const ghost = sliced && i > selBand;
            const picked = sliced && i === selBand;
            return (
              <group key={`${b.index}-${b.z0}`} ref={(el) => void (groups.current[i] = el)}>
                <SliceMesh
                  geo={geos[i]}
                  color={ghost ? palette.muted : picked ? palette.raised : i % 2 ? c1 : c0}
                  riskColor={palette.danger}
                  supportColor={palette.muted}
                  ghost={ghost}
                  holo={sliced ? undefined : holo}
                />
                {picked && <PathLines path={path} y={b.z1 - b.z0 + 0.05} palette={palette} />}
              </group>
            );
          })}
        </group>
      </group>
      {sliced && <LayerHandle x={railX} height={railH} layer={layer} layers={layers} palette={palette} onLayer={onLayer} />}
    </group>
  );
}

/**
 * A handle on a rail beside the part. Drag it up or down to pick the layer on
 * show, or tap the rail to jump there. It sets the same value as the layer
 * slider, which is how a keyboard does this. The rail stands at the bottom of
 * the part (its parent's y = 0) and rides the bed, so the pointer math is
 * done in the rail's own frame.
 */
function LayerHandle({
  x,
  height,
  layer,
  layers,
  palette,
  onLayer,
}: {
  x: number;
  height: number;
  layer: number;
  layers: number;
  palette: Palette;
  onLayer: (layer: number) => void;
}) {
  const [hover, setHover] = useState(false);
  const [held, setHeld] = useState(false);
  const root = useRef<THREE.Group>(null);
  // Scratch objects for the pointer math, made on first use and kept.
  const tools = useRef<{ plane: THREE.Plane; normal: THREE.Vector3; point: THREE.Vector3; origin: THREE.Vector3 } | null>(null);
  /** How far above the pointer the handle was when it was grabbed. */
  const grab = useRef(0);
  const knobY = ((layer + 1) / layers) * height;
  const tint = useGlow(palette.signal, hover || held ? 2.1 : 1.3);

  const layerAt = (y: number) => Math.max(0, Math.min(layers - 1, Math.round((y / Math.max(1e-6, height)) * layers - 1)));

  /** How high the pointer is, in the rail's frame, on an upright plane through the rail turned to face the camera. */
  const heightUnder = (e: ThreeEvent<PointerEvent> | ThreeEvent<MouseEvent>): number | null => {
    const g = root.current;
    if (!g) return null;
    const s = (tools.current ??= { plane: new THREE.Plane(), normal: new THREE.Vector3(), point: new THREE.Vector3(), origin: new THREE.Vector3() });
    g.getWorldPosition(s.origin);
    s.normal.set(e.camera.position.x - s.origin.x, 0, e.camera.position.z - s.origin.z);
    if (s.normal.lengthSq() < 1e-4) s.normal.set(0, 0, 1);
    s.normal.normalize();
    s.plane.setFromNormalAndCoplanarPoint(s.normal, s.origin);
    if (!e.ray.intersectPlane(s.plane, s.point)) return null;
    return g.worldToLocal(s.point).y;
  };

  const drag = useStageDrag({
    onStart: (e) => {
      const y = heightUnder(e);
      grab.current = y === null ? 0 : knobY - y;
      setHeld(true);
      setCursor("grabbing");
    },
    onDrag: (e) => {
      const y = heightUnder(e);
      if (y === null) return;
      const next = layerAt(y + grab.current);
      if (next !== layer) onLayer(next);
    },
    onEnd: () => {
      setHeld(false);
      setCursor(hover ? "grab" : "");
    },
  });

  return (
    <group ref={root} position={[x, 0, 0]}>
      {/* The rail, standing on the bed, with a stop at each end */}
      <mesh position={[0, (height + 0.15 - PREVIEW_LIFT) / 2, 0]}>
        <cylinderGeometry args={[0.022, 0.022, height + 0.15 + PREVIEW_LIFT, 10]} />
        <meshStandardMaterial {...M.steel} />
      </mesh>
      {[-PREVIEW_LIFT + 0.025, height + 0.15].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <cylinderGeometry args={[0.06, 0.06, 0.05, 16]} />
          <meshStandardMaterial {...M.darkMetal} />
        </mesh>
      ))}
      {/* Tap anywhere along the rail to jump to that layer */}
      <mesh
        visible={false}
        position={[0, height / 2, 0]}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          // A drag to turn the camera isn't a tap, and a tap on the handle itself shouldn't nudge it.
          if (e.delta > 6) return;
          const y = heightUnder(e);
          if (y === null || Math.abs(y - knobY) < 0.34) return;
          e.stopPropagation();
          onLayer(layerAt(y));
        }}
        onPointerOver={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          if (!held) setCursor("pointer");
        }}
        onPointerOut={() => {
          if (!held) setCursor(hover ? "grab" : "");
        }}
      >
        <cylinderGeometry args={[0.2, 0.2, height + 0.3, 8]} />
      </mesh>

      {/* The handle: a glowing collar with a pointer toward the layer it picks */}
      <group position={[0, knobY, 0]}>
        <mesh position={[-0.26, 0, 0]}>
          <boxGeometry args={[0.4, 0.016, 0.016]} />
          <meshBasicMaterial color={tint} toneMapped={false} />
        </mesh>
        <mesh>
          <cylinderGeometry args={[0.12, 0.12, 0.1, 28]} />
          <meshBasicMaterial color={tint} toneMapped={false} />
        </mesh>
        {[-0.065, 0.065].map((y) => (
          <mesh key={y} position={[0, y, 0]}>
            <cylinderGeometry args={[0.15, 0.15, 0.03, 28]} />
            <meshStandardMaterial {...M.darkMetal} />
          </mesh>
        ))}
        <mesh
          visible={false}
          {...drag}
          onPointerOver={(e: ThreeEvent<PointerEvent>) => {
            e.stopPropagation();
            setHover(true);
            setCursor(held ? "grabbing" : "grab");
          }}
          onPointerOut={() => {
            setHover(false);
            if (!held) setCursor("");
          }}
        >
          <sphereGeometry args={[0.34, 12, 10]} />
        </mesh>
      </group>
    </group>
  );
}

/** The picked layer's toolpath, drawn on top of its slice. */
function PathLines({ path, y, palette }: { path: Toolpath; y: number; palette: Palette }) {
  const { walls, infill, support } = useMemo(() => {
    const p = (x: number, yy: number): V3 => [x, y, -yy];
    const loopSegs = (loops: Pt[][]) =>
      loops.flatMap((l) => l.flatMap((a, i) => [p(a[0], a[1]), p(l[(i + 1) % l.length][0], l[(i + 1) % l.length][1])]));
    return {
      walls: loopSegs(path.walls),
      infill: path.infill.flatMap(([x1, y1, x2, y2]) => [p(x1, y1), p(x2, y2)]),
      support: loopSegs(path.support),
    };
  }, [path, y]);
  return (
    <>
      {infill.length > 0 && <Line points={infill} segments color={palette.signal} lineWidth={1.4} />}
      {support.length > 0 && <Line points={support} segments color={palette.muted} lineWidth={1.4} />}
      {walls.length > 0 && <Line points={walls} segments color={palette.text} lineWidth={2.6} />}
    </>
  );
}

/* ----------------------------------------------------------------------------
 * Printing: a bed-slinger printer
 * ------------------------------------------------------------------------- */

/** An unseen, generous target around a part, so it's easy to tap and to hover. */
function PartHit({
  id,
  position,
  size,
  onPart,
  onHoverPart,
}: {
  id: PartId;
  position: V3;
  size: V3;
  onPart: (id: PartId) => void;
  onHoverPart: (id: PartId, on: boolean) => void;
}) {
  return (
    <mesh
      visible={false}
      position={position}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        // A drag to turn the camera isn't a tap.
        if (e.delta > 6) return;
        e.stopPropagation();
        onPart(id);
      }}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        setCursor("pointer");
        onHoverPart(id, true);
      }}
      onPointerOut={() => {
        setCursor("");
        onHoverPart(id, false);
      }}
    >
      <boxGeometry args={size} />
    </mesh>
  );
}

const NO_BANDS: Band[] = [];

function PrinterRig(props: PrinterViewProps & { fit: PreviewFit }) {
  const { object, stage, bands, layers, layer, status, progress, path, sag, failAt, palette, brand, reducedMotion, part, hoverPart, onPart, onHoverPart } = props;
  const printing = stage === "printer";
  // The preview builds its own slices: the print's are only made once there's a print.
  const geos = useBandGeometry(printing ? bands : NO_BANDS, sag);
  const [c0, c1] = useShades(brand.primary);
  const sheet = useSheetColor(palette);
  const teeth = useStripes("#26262A", "#0E0E10", "u", 70);
  const thread = useStripes("#E6E9EC", "#8A9097", "v", 110, 0.05);
  // Where the head goes when it isn't printing; during a print the frame loop follows the live progress.
  const parked = printerTargets(props);
  const running = printing && status === "running";
  const finished = printing && status === "done";
  const shown = finished ? bands.length : running ? Math.floor(progress) : 0;
  const cur = bands[Math.max(0, Math.min(bands.length - 1, Math.floor(progress)))];
  /** 0 = plain, 1 = under the pointer, 2 = its card is open. */
  const level = (id: PartId) => (part === id ? 2 : hoverPart === id ? 1 : 0);

  // What the control screen says.
  const frac = bands.length ? (finished ? 1 : running ? progress / bands.length : 0) : 0;
  const layerNow = finished ? layers : Math.min(layers, Math.floor(frac * layers) + (running ? 1 : 0));

  const bed = useRef<THREE.Group>(null);
  const gantry = useRef<THREE.Group>(null);
  const carriage = useRef<THREE.Group>(null);
  const spool = useRef<THREE.Group>(null);
  const started = useRef(false);
  /** Once a print starts, the head eases down from where it was parked, then follows the path exactly. */
  const settled = useRef(false);
  /** Where the head was when the tubes were last bent, and the scratch curve they're bent along. */
  const bentAt = useRef<{ x: number; y: number } | null>(null);
  const curve = useRef<Float32Array | null>(null);

  const tubes = useMemo(() => ({ feed: makeTube(), filament: makeTube(), loom: makeTube() }), []);
  useEffect(
    () => () => {
      tubes.feed.dispose();
      tubes.filament.dispose();
      tubes.loom.dispose();
    },
    [tubes]
  );

  useFrame(({ invalidate }, dt) => {
    const target = liveTarget(props, parked);
    if (!running) settled.current = false;
    else if (!settled.current && gantry.current && carriage.current && bed.current) {
      const off =
        Math.abs(gantry.current.position.y - (BED_TOP + target.z * U)) +
        Math.abs(carriage.current.position.x - target.x * U) +
        Math.abs(bed.current.position.z - target.bed);
      settled.current = off < 0.04;
    }
    const snap = reducedMotion || (running && settled.current) || !started.current;
    started.current = true;
    const speed = running ? 9 : 5;
    const ease = (from: number, to: number) => (snap ? to : THREE.MathUtils.damp(from, to, speed, dt));
    if (bed.current) bed.current.position.z = ease(bed.current.position.z, target.bed);
    if (gantry.current) gantry.current.position.y = ease(gantry.current.position.y, BED_TOP + target.z * U);
    if (carriage.current) carriage.current.position.x = ease(carriage.current.position.x, target.x * U);
    if (spool.current && running && !reducedMotion) spool.current.rotation.x -= dt * 0.5;
    // Drawing on demand between prints: keep frames coming until the head and bed have parked.
    if (
      !running &&
      ((bed.current && Math.abs(bed.current.position.z - target.bed) > 0.002) ||
        (gantry.current && Math.abs(gantry.current.position.y - (BED_TOP + target.z * U)) > 0.002) ||
        (carriage.current && Math.abs(carriage.current.position.x - target.x * U) > 0.002))
    )
      invalidate();

    // The feed tube and the wire loom follow the head. Re-bend them only when it has moved.
    const hx = carriage.current ? carriage.current.position.x : 0;
    const gy = gantry.current ? gantry.current.position.y : BED_TOP;
    const at = (bentAt.current ??= { x: NaN, y: NaN });
    if (at.x !== hx || at.y !== gy) {
      at.x = hx;
      at.y = gy;
      const p = (curve.current ??= new Float32Array(12));
      // From the guide on the top bar, up and over, then straight down into the extruder.
      setCurve(p, GUIDE[0] - 0.14, GUIDE[1] + 0.08, GUIDE[2], GUIDE[0] - 1.2, GUIDE[1] + 1.2, GUIDE[2] + 0.25, hx + 0.2, gy + 3.4, 0.02, hx, gy + 1.9, -0.12);
      bendTube(tubes.feed, 0.05, p);
      bendTube(tubes.filament, 0.018, p);
      // From the back of the head, up and across to the top of the left upright.
      setCurve(p, hx - 0.15, gy + 1.5, -0.5, hx - 0.5, gy + 2.9, -1.0, LOOM[0] + 0.9, LOOM[1] + 1.1, LOOM[2] - 0.4, LOOM[0], LOOM[1], LOOM[2]);
      bendTube(tubes.loom, 0.065, p);
    }
  });

  return (
    <group>
      <Frame teeth={teeth} thread={thread} />
      <ControlBox
        mode={printing ? "print" : stage === "sliced" ? "sliced" : "model"}
        name={object.name}
        path={stage === "sliced" ? path : null}
        size={object.size}
        state={finished ? COPY.screen.done : running ? COPY.screen.printing : COPY.screen.ready}
        layerText={COPY.screen.layer(printing ? layerNow : layer + 1, layers)}
        percent={Math.round(frac * 100)}
        nozzleText={COPY.screen.nozzle(running ? NOZZLE_C : ROOM_C)}
        bedText={COPY.screen.bed(running ? BED_C : ROOM_C)}
        hot={running}
        palette={palette}
        accent={brand.primary}
        level={level("screen")}
      />
      {printing && (
        <group position={CONTROL_BOX} rotation={[0, -0.2, 0]}>
          <PartHit id="screen" position={[0, 0.6, 0]} size={[1.45, 1.25, 0.95]} onPart={onPart} onHoverPart={onHoverPart} />
        </group>
      )}

      {/* The bed slides front to back, carrying the print */}
      <group ref={bed}>
        <Bed accent={brand.accent} sheet={sheet} signal={palette.signal} level={level("bed")} />
        {printing && <PartHit id="bed" position={[0, BED_TOP - 0.14, 0]} size={[4.7, 0.34, 4.7]} onPart={onPart} onHoverPart={onHoverPart} />}
        {!printing && <PreviewStand {...props} />}
        <group position={[0, BED_TOP, 0]} scale={U}>
          {bands.map((b, i) =>
            i < shown ? (
              <group key={`${b.index}-${b.z0}`} position={[0, b.z0, 0]}>
                <SliceMesh geo={geos[i]} color={i % 2 ? c1 : c0} riskColor={palette.danger} supportColor={palette.muted} />
              </group>
            ) : null
          )}
          {running && cur && (
            <PrintingLines path={path} live={props.live} band={Math.floor(progress)} y={cur.z1} color={brand.primary} />
          )}
          {failAt >= 0 && shown > failAt + 1 && <Strings color={palette.danger} />}
        </group>
      </group>

      {/* The gantry climbs a layer at a time; the head slides along it */}
      <group ref={gantry}>
        <Gantry teeth={teeth} />
        <group ref={carriage}>
          <Hotend hot={running} accent={brand.accent} signal={palette.signal} level={level("nozzle")} />
          {printing && <PartHit id="nozzle" position={[0.06, 0.92, -0.1]} size={[1.05, 1.95, 1.0]} onPart={onPart} onHoverPart={onHoverPart} />}
        </group>
      </group>

      {/* Spool on an arm off the right upright */}
      <mesh position={[(UPRIGHT_X + SPOOL[0] + 0.6) / 2, SPOOL[1], SPOOL[2]]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.05, 0.05, SPOOL[0] + 0.6 - UPRIGHT_X, 12]} />
        <meshStandardMaterial {...M.steel} />
      </mesh>
      <group position={SPOOL} ref={spool}>
        <Spool color={brand.primary} />
      </group>
      <SpoolHalo signal={palette.signal} level={level("spool")} />
      {printing && <PartHit id="spool" position={SPOOL} size={[1.4, 3.2, 3.2]} onPart={onPart} onHoverPart={onHoverPart} />}

      {/* Filament: off the spool to the guide, then through the clear feed tube to the head */}
      <Line points={FEED} color={brand.primary} lineWidth={2.2} />
      <mesh geometry={tubes.filament} frustumCulled={false}>
        <meshStandardMaterial color={brand.primary} roughness={0.45} />
      </mesh>
      <mesh geometry={tubes.feed} frustumCulled={false}>
        <meshStandardMaterial color="#F4F6F7" transparent opacity={0.38} roughness={0.25} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      {/* The wire loom that carries power and signals to the head */}
      <mesh geometry={tubes.loom} frustumCulled={false}>
        <meshStandardMaterial color="#17181A" roughness={0.8} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

/** The layer being drawn: its path, revealed as the nozzle goes, read from the live progress every frame. */
function PrintingLines({
  path,
  live,
  band,
  y,
  color,
}: {
  path: Toolpath;
  live: PrinterViewProps["live"];
  /** The band this path belongs to. */
  band: number;
  y: number;
  color: string;
}) {
  const geo = useMemo(() => {
    const pos: number[] = [];
    for (const [x1, y1, x2, y2] of path.order) pos.push(x1, y, -y1, x2, y, -y2);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    return g;
  }, [path, y]);
  useEffect(() => () => geo.dispose(), [geo]);
  const line = useRef<THREE.LineSegments>(null);
  useFrame(() => {
    const p = live.current ?? band;
    const frac = Math.floor(p) === band ? p - band : 1;
    line.current?.geometry.setDrawRange(0, pathProgress(path, frac).done * 2);
  });
  return (
    <lineSegments ref={line} geometry={geo}>
      <lineBasicMaterial color={color} toneMapped={false} />
    </lineSegments>
  );
}

/** Strands of plastic hanging under the arch where it sagged: one instanced draw for all twelve. */
function Strings({ color }: { color: string }) {
  const strands = useMemo(
    () =>
      [-7, -4, -1.5, 1.5, 4, 7].flatMap((x, i) =>
        [-4, 3].map((y, j) => {
          const droop = SAG_MM * (1 - (x / ARCH_SUPPORT_X) ** 2);
          const len = 2 + ((i * 3 + j * 5) % 4);
          return { x, y, top: archUnderside(x) - droop, len };
        })
      ),
    []
  );
  const geometry = useMemo(() => new THREE.CylinderGeometry(0.45, 0.2, 1, 6), []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const mesh = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const place = new THREE.Matrix4();
    strands.forEach((st, i) => {
      // A unit-tall strand, stretched to its length and hung from the underside.
      place.makeScale(1, st.len, 1).setPosition(st.x, st.top - st.len / 2, -st.y);
      m.setMatrixAt(i, place);
    });
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  }, [strands]);
  return (
    <instancedMesh ref={mesh} args={[geometry, undefined, strands.length]}>
      <meshStandardMaterial color={color} roughness={0.6} />
    </instancedMesh>
  );
}

/** Everything that stays put: base, uprights, the bed's rods and belt, and the Z drive. */
const Frame = memo(function Frame({ teeth, thread }: { teeth: THREE.Texture; thread: THREE.Texture }) {
  const uprightH = FRAME_TOP - 0.12;
  // Shapes that repeat are made once and shared.
  const geo = useMemo(
    () => ({
      foot: new THREE.CylinderGeometry(0.2, 0.27, 0.12, 24),
      rod: new THREE.CylinderGeometry(0.045, 0.045, 5.7, 12),
      holder: new THREE.BoxGeometry(0.22, 0.12, 0.2),
      screw: new THREE.CylinderGeometry(0.045, 0.045, FRAME_TOP - 1.5, 12),
      coupler: new THREE.CylinderGeometry(0.09, 0.09, 0.22, 16),
    }),
    []
  );
  useEffect(
    () => () => {
      geo.foot.dispose();
      geo.rod.dispose();
      geo.holder.dispose();
      geo.screw.dispose();
      geo.coupler.dispose();
    },
    [geo]
  );
  const feet: [number, number][] = [
    [-2.0, -2.9],
    [2.0, -2.9],
    [-2.0, 2.9],
    [2.0, 2.9],
    [-UPRIGHT_X, BEAM_Z],
    [UPRIGHT_X, BEAM_Z],
  ];
  return (
    <group>
      {/* Rubber feet */}
      {feet.map(([x, z]) => (
        <mesh key={`${x}${z}`} geometry={geo.foot} position={[x, 0.06, z]}>
          <meshStandardMaterial {...RUBBER} />
        </mesh>
      ))}
      {/* Base: two side rails and two cross bars, with the Y extrusion down the middle */}
      {[-2.0, 2.0].map((x) => (
        <mesh key={x} position={[x, 0.52, 0]}>
          <boxGeometry args={[0.4, 0.8, 6.2]} />
          <meshStandardMaterial {...M.aluminum} />
        </mesh>
      ))}
      {[-2.9, 2.9].map((z) => (
        <mesh key={z} position={[0, 0.72, z]}>
          <boxGeometry args={[3.6, 0.4, 0.4]} />
          <meshStandardMaterial {...M.aluminum} />
        </mesh>
      ))}
      <mesh position={[0, 0.82, 0]}>
        <boxGeometry args={[0.8, 0.2, 5.4]} />
        <meshStandardMaterial {...M.darkMetal} />
      </mesh>
      {/* The two polished rods the bed rides on, held at each end */}
      {[-0.95, 0.95].map((x) => (
        <group key={x}>
          <mesh geometry={geo.rod} position={[x, 1.0, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <meshStandardMaterial {...M.steel} />
          </mesh>
          {[-2.8, 2.8].map((z) => (
            <mesh key={z} geometry={geo.holder} position={[x, 0.975, z]}>
              <meshStandardMaterial {...M.blackPlastic} />
            </mesh>
          ))}
        </group>
      ))}
      {/* Y drive: a toothed belt looped between a motor pulley at the back and an idler at the front */}
      {[1.0, 0.936].map((y) => (
        <mesh key={y} position={[0, y, 0]} rotation={[0, Math.PI / 2, 0]} scale={[5.26, 1, 1]}>
          <boxGeometry args={[1, 0.012, 0.09]} />
          <meshStandardMaterial map={teeth} roughness={0.85} />
        </mesh>
      ))}
      {[-2.63, 2.63].map((z) => (
        <mesh key={z} position={[0, 0.968, z]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.036, 0.036, 0.13, 16]} />
          <meshStandardMaterial {...M.steel} />
        </mesh>
      ))}
      <RoundedBox args={[0.45, 0.45, 0.45]} radius={0.04} position={[0, 0.72, -3.34]}>
        <meshStandardMaterial {...M.blackPlastic} />
      </RoundedBox>

      {/* Uprights and the top bar */}
      {[-UPRIGHT_X, UPRIGHT_X].map((x) => (
        <mesh key={x} position={[x, 0.12 + uprightH / 2, BEAM_Z]}>
          <boxGeometry args={[0.4, uprightH, 0.8]} />
          <meshStandardMaterial {...M.aluminum} />
        </mesh>
      ))}
      {[-UPRIGHT_X, UPRIGHT_X].map((x) => (
        <mesh key={`f${x}`} position={[x * 0.83, 0.5, BEAM_Z]}>
          <boxGeometry args={[0.7, 0.6, 0.8]} />
          <meshStandardMaterial {...M.aluminum} />
        </mesh>
      ))}
      <mesh position={[0, FRAME_TOP, BEAM_Z]}>
        <boxGeometry args={[UPRIGHT_X * 2 + 0.4, 0.4, 0.8]} />
        <meshStandardMaterial {...M.aluminum} />
      </mesh>

      {/* Z drive on both sides: motor, coupler, threaded lead screw, and a bearing block at the top */}
      {Z_SCREWS.map(([x, z]) => (
        <group key={x} position={[x, 0, z]}>
          <mesh position={[0, 0.86, -0.2]}>
            <boxGeometry args={[0.5, 0.06, 0.62]} />
            <meshStandardMaterial {...M.darkMetal} />
          </mesh>
          <RoundedBox args={[0.45, 0.45, 0.45]} radius={0.04} position={[0, 1.12, 0]}>
            <meshStandardMaterial {...M.blackPlastic} />
          </RoundedBox>
          <mesh geometry={geo.coupler} position={[0, 1.46, 0]}>
            <meshStandardMaterial {...M.aluminum} />
          </mesh>
          <mesh geometry={geo.screw} position={[0, (1.5 + FRAME_TOP) / 2, 0]}>
            <meshStandardMaterial map={thread} metalness={0.9} roughness={0.35} />
          </mesh>
          <mesh position={[0, FRAME_TOP - 0.26, -0.2]}>
            <boxGeometry args={[0.34, 0.1, 0.52]} />
            <meshStandardMaterial {...M.blackPlastic} />
          </mesh>
        </group>
      ))}

      {/* The filament guide on the top bar, with a brass fitting for the feed tube */}
      <RoundedBox args={[0.34, 0.26, 0.3]} radius={0.04} position={[GUIDE[0], FRAME_TOP + 0.33, GUIDE[2]]}>
        <meshStandardMaterial {...M.blackPlastic} />
      </RoundedBox>
      <mesh position={[GUIDE[0] - 0.16, GUIDE[1] + 0.07, GUIDE[2]]} rotation={[0, 0, 0.5]}>
        <cylinderGeometry args={[0.065, 0.065, 0.14, 12]} />
        <meshStandardMaterial {...BRASS} />
      </mesh>
      {/* The wire loom's run down the back of the left upright to the electronics */}
      <mesh position={[LOOM[0], LOOM[1], LOOM[2]]}>
        <boxGeometry args={[0.22, 0.14, 0.2]} />
        <meshStandardMaterial {...M.blackPlastic} />
      </mesh>
      <mesh position={[-UPRIGHT_X, (FRAME_TOP + 0.9) / 2, BEAM_Z - 0.45]}>
        <boxGeometry args={[0.12, FRAME_TOP - 0.9, 0.1]} />
        <meshStandardMaterial color="#17181A" roughness={0.8} />
      </mesh>
    </group>
  );
});

/**
 * The control box at the front right: a base and a tilted housing with the
 * status screen. The screen is drawn on a canvas and redrawn only when what
 * it says changes. Before printing it names the model; sliced, it draws the
 * picked layer's path from above, the same one shown on the preview.
 */
function ControlBox({
  mode,
  name,
  path,
  size,
  state,
  layerText,
  percent,
  nozzleText,
  bedText,
  hot,
  palette,
  accent,
  level,
  panel,
}: {
  /** Set to draw just the screen, flush on a panel at this point and facing front (the enclosed printer). */
  panel?: V3;
  mode: "model" | "sliced" | "print";
  name: string;
  path: Toolpath | null;
  size: { w: number; d: number };
  state: string;
  layerText: string;
  percent: number;
  nozzleText: string;
  bedText: string;
  hot: boolean;
  palette: Palette;
  accent: string;
  level: number;
}) {
  const { canvas, tex, refresh } = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 384;
    canvas.height = 240;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const refresh = () => {
      tex.needsUpdate = true;
    };
    return { canvas, tex, refresh };
  }, []);
  useEffect(() => () => tex.dispose(), [tex]);

  const { signal, text, muted, line, danger } = palette;
  useEffect(() => {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    const mono = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';
    ctx.fillStyle = "#05080B";
    ctx.fillRect(0, 0, w, h);
    ctx.textBaseline = "middle";
    if (mode === "model") {
      ctx.font = `700 34px ${mono}`;
      ctx.textAlign = "left";
      ctx.fillStyle = signal;
      ctx.fillText(COPY.screen.model, 22, 42);
      ctx.font = `600 32px ${mono}`;
      ctx.fillStyle = text;
      ctx.fillText(name, 22, 108);
      ctx.font = `600 27px ${mono}`;
      ctx.fillStyle = muted;
      ctx.fillText(COPY.screen.sliceFirst, 22, 190);
      refresh();
      return;
    }
    if (mode === "sliced") {
      ctx.font = `700 30px ${mono}`;
      ctx.textAlign = "left";
      ctx.fillStyle = signal;
      ctx.fillText(COPY.screen.sliced, 22, 36);
      ctx.textAlign = "right";
      ctx.fillStyle = text;
      ctx.fillText(layerText, w - 22, 36);
      if (path) {
        // The layer from above, fitted to the space under the top row (part y points up the screen).
        const box = { x: 22, y: 66, w: w - 44, h: h - 82 };
        const k = Math.min(box.w / size.w, box.h / size.d) * 0.92;
        const cx = box.x + box.w / 2;
        const cy = box.y + box.h / 2;
        const X = (x: number) => cx + x * k;
        const Y = (y: number) => cy - y * k;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.strokeStyle = signal;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (const [x1, y1, x2, y2] of path.infill) {
          ctx.moveTo(X(x1), Y(y1));
          ctx.lineTo(X(x2), Y(y2));
        }
        ctx.stroke();
        const loops = (list: Pt[][], color: string, width: number) => {
          ctx.strokeStyle = color;
          ctx.lineWidth = width;
          ctx.beginPath();
          for (const l of list) {
            l.forEach(([x, y], i) => (i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y))));
            ctx.closePath();
          }
          ctx.stroke();
        };
        loops(path.support, muted, 1.6);
        loops(path.walls, text, 3);
      }
      refresh();
      return;
    }
    // Top row: what it's doing, and how far along
    ctx.font = `700 34px ${mono}`;
    ctx.textAlign = "left";
    ctx.fillStyle = signal;
    ctx.fillText(state, 22, 42);
    ctx.textAlign = "right";
    ctx.fillStyle = text;
    ctx.fillText(COPY.units.percent(percent), w - 22, 42);
    // Middle: the layer, over a progress bar
    ctx.font = `600 36px ${mono}`;
    ctx.textAlign = "left";
    ctx.fillText(layerText, 22, 108);
    ctx.fillStyle = line;
    ctx.fillRect(22, 142, w - 44, 16);
    ctx.fillStyle = accent;
    ctx.fillRect(22, 142, ((w - 44) * percent) / 100, 16);
    // Bottom: temperatures
    ctx.font = `600 27px ${mono}`;
    ctx.fillStyle = hot ? danger : muted;
    ctx.fillText(nozzleText, 22, 200);
    ctx.textAlign = "right";
    ctx.fillStyle = muted;
    ctx.fillText(bedText, w - 22, 200);
    refresh();
  }, [canvas, refresh, mode, name, path, size.w, size.d, state, layerText, percent, nozzleText, bedText, hot, accent, signal, text, muted, line, danger]);

  const gain = useGlow("#FFFFFF", 1.2);
  const ring = useGlow(signal, level === 2 ? 2.1 : 1.4);

  if (panel) {
    return (
      <group position={panel}>
        <mesh position={[0, 0, -0.004]}>
          <planeGeometry args={[0.98, 0.66]} />
          {level > 0 ? <meshBasicMaterial key="lit" color={ring} toneMapped={false} /> : <meshStandardMaterial key="dark" {...M.gloss} />}
        </mesh>
        <mesh>
          <planeGeometry args={[0.86, 0.54]} />
          <meshBasicMaterial map={tex} color={gain} toneMapped={false} />
        </mesh>
      </group>
    );
  }

  return (
    <group position={CONTROL_BOX} rotation={[0, -0.2, 0]}>
      <RoundedBox args={[1.3, 0.42, 0.62]} radius={0.05} position={[0, 0.23, 0]}>
        <meshStandardMaterial {...M.blackPlastic} />
      </RoundedBox>
      {[-0.5, 0.5].map((x) => (
        <mesh key={x} position={[x, 0.012, 0]}>
          <boxGeometry args={[0.2, 0.024, 0.5]} />
          <meshStandardMaterial {...RUBBER} />
        </mesh>
      ))}
      {/* The housing leans back so the screen faces up at whoever is using it */}
      <group position={[0, 0.72, -0.02]} rotation={[-0.5, 0, 0]}>
        <RoundedBox args={[1.3, 0.8, 0.12]} radius={0.04}>
          <meshStandardMaterial {...M.blackPlastic} />
        </RoundedBox>
        {/* Bezel: lights up when the screen is hovered or its card is open */}
        <mesh position={[-0.13, 0, 0.0615]}>
          <planeGeometry args={[0.95, 0.63]} />
          {level > 0 ? <meshBasicMaterial key="lit" color={ring} toneMapped={false} /> : <meshStandardMaterial key="dark" {...M.gloss} />}
        </mesh>
        <mesh position={[-0.13, 0, 0.063]}>
          <planeGeometry args={[0.86, 0.54]} />
          <meshBasicMaterial map={tex} color={gain} toneMapped={false} />
        </mesh>
        {/* The dial you turn and press to pick things on a real one */}
        <mesh position={[0.47, 0, 0.09]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.09, 0.1, 0.07, 24]} />
          <meshStandardMaterial {...M.aluminum} />
        </mesh>
        <mesh position={[0.47, 0.05, 0.127]}>
          <boxGeometry args={[0.014, 0.05, 0.004]} />
          <meshStandardMaterial {...M.blackPlastic} />
        </mesh>
      </group>
    </group>
  );
}

/** The part of the gantry that doesn't slide: beam, guide rods, drive belt, X motor and the nuts on the lead screws. */
const Gantry = memo(function Gantry({ teeth }: { teeth: THREE.Texture }) {
  const railZ = BEAM_Z + 0.27;
  return (
    <group>
      <mesh position={[0, 0.75, BEAM_Z]}>
        <boxGeometry args={[UPRIGHT_X * 2 + 0.1, 0.4, 0.4]} />
        <meshStandardMaterial {...M.aluminum} />
      </mesh>
      {/* Two polished rods the head rides on, with the X belt running between them */}
      {[0.9, 0.6].map((y) => (
        <mesh key={y} position={[0, y, railZ]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.035, 0.035, UPRIGHT_X * 2 - 0.5, 12]} />
          <meshStandardMaterial {...M.steel} />
        </mesh>
      ))}
      {[0.79, 0.71].map((y) => (
        <mesh key={y} position={[0.15, y, railZ]} scale={[5.0, 1, 1]}>
          <boxGeometry args={[1, 0.012, 0.07]} />
          <meshStandardMaterial map={teeth} roughness={0.85} />
        </mesh>
      ))}
      {/* X motor on the left, belt idler on the right */}
      <RoundedBox args={[0.55, 0.55, 0.5]} radius={0.04} position={[-UPRIGHT_X + 0.55, 0.75, BEAM_Z + 0.45]}>
        <meshStandardMaterial {...M.blackPlastic} />
      </RoundedBox>
      <RoundedBox args={[0.3, 0.5, 0.3]} radius={0.03} position={[UPRIGHT_X - 0.35, 0.75, BEAM_Z + 0.3]}>
        <meshStandardMaterial {...M.blackPlastic} />
      </RoundedBox>
      <mesh position={[UPRIGHT_X - 0.35, 0.75, BEAM_Z + 0.46]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.05, 0.05, 0.04, 16]} />
        <meshStandardMaterial {...M.steel} />
      </mesh>
      {/* Brass nuts: as the lead screws turn, these climb, and the whole gantry with them */}
      {Z_SCREWS.map(([x, z]) => (
        <group key={x}>
          <mesh position={[x, 0.62, (z + BEAM_Z) / 2 + 0.1]}>
            <boxGeometry args={[0.36, 0.14, Math.abs(z - BEAM_Z) + 0.2]} />
            <meshStandardMaterial {...M.blackPlastic} />
          </mesh>
          <mesh position={[x, 0.62, z]}>
            <cylinderGeometry args={[0.1, 0.1, 0.18, 16]} />
            <meshStandardMaterial {...BRASS} />
          </mesh>
        </group>
      ))}
    </group>
  );
});

/** The bed and everything that slides with it. Its top surface is at BED_TOP. */
const Bed = memo(function Bed({ accent, sheet, signal, level }: { accent: string; sheet: string; signal: string; level: number }) {
  const corners: [number, number][] = [
    [-2.0, -2.0],
    [2.0, -2.0],
    [-2.0, 2.0],
    [2.0, 2.0],
  ];
  const bearings: [number, number][] = [
    [-0.95, -1.1],
    [0.95, -1.1],
    [-0.95, 1.1],
    [0.95, 1.1],
  ];
  const geo = useMemo(
    () => ({
      spring: new THREE.CylinderGeometry(0.07, 0.07, 0.26, 10),
      knob: new THREE.CylinderGeometry(0.16, 0.16, 0.1, 18),
      bearing: new THREE.BoxGeometry(0.26, 0.13, 0.36),
    }),
    []
  );
  useEffect(
    () => () => {
      geo.spring.dispose();
      geo.knob.dispose();
      geo.bearing.dispose();
    },
    [geo]
  );
  const ring = useGlow(signal, level === 2 ? 2.1 : 1.4);
  return (
    <group>
      {/* Carriage plate, on four bearing blocks that slide along the rods */}
      <mesh position={[0, 1.08, 0]}>
        <boxGeometry args={[3.9, 0.06, 3.9]} />
        <meshStandardMaterial {...M.aluminum} />
      </mesh>
      {bearings.map(([x, z]) => (
        <mesh key={`${x}${z}`} geometry={geo.bearing} position={[x, 0.985, z]}>
          <meshStandardMaterial {...M.darkMetal} />
        </mesh>
      ))}
      {corners.map(([x, z]) => (
        <group key={`${x}${z}`} position={[x, 0, z]}>
          {/* Leveling spring and knob */}
          <mesh geometry={geo.spring} position={[0, 1.24, 0]}>
            <meshStandardMaterial color="#B9BEC4" metalness={0.8} roughness={0.35} />
          </mesh>
          <mesh geometry={geo.knob} position={[0, 0.98, 0]}>
            <meshStandardMaterial color={accent} roughness={0.5} />
          </mesh>
        </group>
      ))}
      {/* The heated plate, and the textured build sheet on top of it */}
      <RoundedBox args={[4.7, 0.08, 4.7]} radius={0.02} position={[0, 1.44, 0]}>
        <meshStandardMaterial {...M.aluminum} />
      </RoundedBox>
      <mesh position={[0, BED_TOP - 0.02, 0]}>
        <boxGeometry args={[4.6, 0.04, 4.6]} />
        <meshStandardMaterial color={sheet} roughness={0.85} metalness={0.25} />
      </mesh>
      {/* The bed's power lead, out the back */}
      <mesh position={[0.9, 1.4, -2.42]}>
        <boxGeometry args={[0.34, 0.1, 0.16]} />
        <meshStandardMaterial {...M.blackPlastic} />
      </mesh>
      {level > 0 && (
        // A lit edge around the sheet: a square frame lying flat.
        <mesh position={[0, BED_TOP + 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[2.3 * Math.SQRT2, 2.37 * Math.SQRT2, 4, 1, Math.PI / 4]} />
          <meshBasicMaterial color={ring} toneMapped={false} />
        </mesh>
      )}
    </group>
  );
});

/** The print head, with the nozzle tip at the origin. */
const Hotend = memo(function Hotend({ hot, accent, signal, level }: { hot: boolean; accent: string; signal: string; level: number }) {
  const melt = useGlow(HOT, 1.7);
  const ring = useGlow(signal, level === 2 ? 2.1 : 1.4);
  const fin = useMemo(() => new THREE.CylinderGeometry(0.16, 0.16, 0.025, 20), []);
  useEffect(() => () => fin.dispose(), [fin]);
  return (
    <group>
      {/* Brass nozzle: a cone on a hex, with a faint glow at the tip while it's hot */}
      <mesh position={[0, 0.06, 0]}>
        <cylinderGeometry args={[0.08, 0.02, 0.12, 16]} />
        <meshStandardMaterial {...BRASS} emissive={hot ? HOT : "#000000"} emissiveIntensity={hot ? 0.55 : 0} />
      </mesh>
      <mesh position={[0, 0.14, 0]}>
        <cylinderGeometry args={[0.1, 0.1, 0.05, 6]} />
        <meshStandardMaterial {...BRASS} emissive={hot ? HOT : "#000000"} emissiveIntensity={hot ? 0.2 : 0} />
      </mesh>
      {hot && (
        <mesh position={[0, 0.012, 0]}>
          <sphereGeometry args={[0.03, 12, 10]} />
          <meshBasicMaterial color={melt} transparent opacity={0.9} toneMapped={false} />
        </mesh>
      )}
      {/* Heater block, with the heater cartridge through it */}
      <mesh position={[0, 0.26, -0.03]}>
        <boxGeometry args={[0.36, 0.2, 0.3]} />
        <meshStandardMaterial {...M.aluminum} />
      </mesh>
      <mesh position={[0, 0.24, 0.06]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.035, 0.035, 0.44, 12]} />
        <meshStandardMaterial {...M.steel} />
      </mesh>
      {/* Heat sink */}
      <mesh position={[0, 0.56, 0]}>
        <cylinderGeometry args={[0.1, 0.1, 0.4, 16]} />
        <meshStandardMaterial {...M.darkMetal} />
      </mesh>
      {[0.42, 0.5, 0.58, 0.66, 0.74].map((y) => (
        <mesh key={y} geometry={fin} position={[0, y, 0]}>
          <meshStandardMaterial {...M.aluminum} />
        </mesh>
      ))}
      {/* Part-cooling fan on the side, and the duct that aims its air at the fresh plastic */}
      <group position={[0.36, 0.5, 0]}>
        <RoundedBox args={[0.14, 0.52, 0.52]} radius={0.03}>
          <meshStandardMaterial {...M.blackPlastic} />
        </RoundedBox>
        <mesh position={[0.072, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <circleGeometry args={[0.2, 24]} />
          <meshStandardMaterial {...M.darkMetal} />
        </mesh>
        <mesh position={[0.074, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <circleGeometry args={[0.07, 16]} />
          <meshStandardMaterial {...M.blackPlastic} />
        </mesh>
      </group>
      <group position={[0.26, 0.15, 0]} rotation={[0, 0, -0.97]}>
        <mesh rotation={[0, Math.PI / 4, 0]}>
          <cylinderGeometry args={[0.2, 0.07, 0.3, 4]} />
          <meshStandardMaterial {...M.blackPlastic} />
        </mesh>
      </group>
      {/* Bracket back to the carriage on the beam */}
      <mesh position={[0, 0.75, (BEAM_Z + 0.2) / 2]}>
        <boxGeometry args={[0.7, 0.75, Math.abs(BEAM_Z + 0.2) + 0.1]} />
        <meshStandardMaterial {...M.blackPlastic} />
      </mesh>
      {/* Extruder: the motor that pushes the filament in, its gear, and the fitting the feed tube plugs into */}
      <RoundedBox args={[0.8, 0.8, 0.7]} radius={0.05} position={[0, 1.42, -0.12]}>
        <meshStandardMaterial {...M.blackPlastic} />
      </RoundedBox>
      <mesh position={[0.25, 1.42, 0.235]}>
        <boxGeometry args={[0.18, 0.5, 0.02]} />
        <meshStandardMaterial color={accent} roughness={0.5} />
      </mesh>
      <mesh position={[-0.14, 1.42, 0.25]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.13, 0.13, 0.05, 20]} />
        <meshStandardMaterial {...M.aluminum} />
      </mesh>
      <mesh position={[0, 1.87, -0.12]}>
        <cylinderGeometry args={[0.07, 0.07, 0.12, 12]} />
        <meshStandardMaterial {...BRASS} />
      </mesh>
      {level > 0 && (
        <mesh position={[0, 0.1, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.3, 0.014, 8, 40]} />
          <meshBasicMaterial color={ring} toneMapped={false} />
        </mesh>
      )}
    </group>
  );
});

const Spool = memo(function Spool({ color }: { color: string }) {
  const width = 1.0;
  return (
    <group rotation={[0, 0, Math.PI / 2]}>
      {[-width / 2, width / 2].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <cylinderGeometry args={[SPOOL_R, SPOOL_R, 0.06, 48]} />
          <meshStandardMaterial {...M.blackPlastic} transparent opacity={0.85} />
        </mesh>
      ))}
      {/* Wound filament */}
      <mesh>
        <cylinderGeometry args={[SPOOL_R - 0.15, SPOOL_R - 0.15, width - 0.06, 48]} />
        <meshStandardMaterial color={color} roughness={0.45} metalness={0.05} />
      </mesh>
      {/* Hub */}
      <mesh>
        <cylinderGeometry args={[0.28, 0.28, width + 0.12, 24]} />
        <meshStandardMaterial {...M.darkMetal} />
      </mesh>
      {/* A spoke, so you can see it turn */}
      <mesh position={[0, -width / 2 - 0.04, 0]}>
        <boxGeometry args={[SPOOL_R * 1.8, 0.03, 0.14]} />
        <meshStandardMaterial {...M.darkMetal} />
      </mesh>
    </group>
  );
});

/** A lit rim on the spool's outer face while it's hovered or its card is open. */
function SpoolHalo({ signal, level }: { signal: string; level: number }) {
  const ring = useGlow(signal, level === 2 ? 2.1 : 1.4);
  if (level === 0) return null;
  return (
    <mesh position={[SPOOL[0] + 0.56, SPOOL[1], SPOOL[2]]} rotation={[0, Math.PI / 2, 0]}>
      <torusGeometry args={[SPOOL_R + 0.03, 0.022, 8, 64]} />
      <meshBasicMaterial color={ring} toneMapped={false} />
    </mesh>
  );
}

/* ----------------------------------------------------------------------------
 * The enclosed printer: a sponsor's classroom model
 * ------------------------------------------------------------------------- */

/**
 * An enclosed CoreXY printer, like the ones made for classrooms: a cabinet
 * with glass on three sides and a door, the print head riding a beam near the
 * top, and the bed lowering one layer at a time. Its name is on the front and
 * its multicolor unit sits on top (or at the side, when the lid opens). The
 * same parts can be tapped as on the open printer; a tapped part opens the
 * door (and the lid, where it lifts) so you can see in.
 */
const ENC = { W: 6.8, D: 6.8, H: 7.9, BASE: 0.9, HEAD_Y: 5.6, POST: 0.16 } as const;
const ENC_BEAM_Y = ENC.HEAD_Y + 0.75;
const ENC_SCREEN: V3 = [ENC.W / 2 - 1.0, ENC.BASE / 2, ENC.D / 2 + 0.012];

/** How far the bed group sits above its open-printer height, so the layer being printed meets the nozzle. */
export function enclosedLift(zMm: number): number {
  return THREE.MathUtils.clamp(ENC.HEAD_Y - BED_TOP - zMm * U, 0, 6);
}

/** Where the unit of spools sits: on top, or beside the cabinet when the lid lifts. */
function unitFrame(look: PrinterLook) {
  const w = 1.0 + look.slots * 1.05;
  return look.lid
    ? { pos: [ENC.W / 2 + 0.95, 0, -0.6] as V3, rot: Math.PI / 2, w, d: 2.0, h: 1.5 }
    : { pos: [0, ENC.H + 0.04, -0.6] as V3, rot: 0, w, d: 2.4, h: 1.15 };
}

/** The label positions for the enclosed printer's parts, in world space. */
export function enclosedLabelAt(id: PartId | "preview" | "layer" | "sag", look: PrinterLook, t: { x: number; z: number; bed: number }, extra = 0): V3 {
  const bedTop = BED_TOP + enclosedLift(t.z);
  const u = unitFrame(look);
  switch (id) {
    case "spool":
      return look.lid ? [u.pos[0], u.h + 0.45, u.pos[2]] : [0, u.pos[1] + u.h + 0.45, u.pos[2]];
    case "nozzle":
      return [t.x * U - 1.0, ENC.HEAD_Y + 0.35, -t.bed];
    case "bed":
      return [-2.0, bedTop + 0.05, 2.6];
    case "screen":
      return [ENC_SCREEN[0], ENC.BASE + 0.3, ENC_SCREEN[2] + 0.1];
    case "preview":
      return [0, bedTop + PREVIEW_LIFT + extra + 0.5, 0];
    case "layer":
      return [0, bedTop + PREVIEW_LIFT + extra, 0];
    case "sag":
      return [0, bedTop + extra - 0.25, 0.6];
  }
}

/** The name on the front: the sponsor's name in the site's typeface, with a bar of their color beside it. */
function useWordmark(text: string | null, color: string, ink: string, height = 160): THREE.CanvasTexture | null {
  const tex = useMemo(() => {
    if (!text) return null;
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    const family = getComputedStyle(document.body).fontFamily || "system-ui, sans-serif";
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const bar = Math.round(height * 0.14);
    ctx.fillStyle = color;
    ctx.fillRect(0, Math.round(height * 0.22), bar, Math.round(height * 0.56));
    let size = Math.round(height * 0.62);
    ctx.font = `700 ${size}px ${family}`;
    const room = canvas.width - bar * 2.4;
    while (ctx.measureText(text).width > room && size > 20) {
      size -= 4;
      ctx.font = `700 ${size}px ${family}`;
    }
    ctx.fillStyle = ink;
    ctx.textBaseline = "middle";
    ctx.fillText(text, bar * 2.2, height / 2 + 2);
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }, [text, color, ink, height]);
  useEffect(() => () => tex?.dispose(), [tex]);
  return tex;
}

const GLASS = { color: "#D6E6EE", transparent: true, opacity: 0.13, roughness: 0.05, metalness: 0.1, depthWrite: false, side: THREE.DoubleSide } as const;

function EnclosedRig(props: PrinterViewProps & { fit: PreviewFit }) {
  const { object, stage, bands, layers, layer, status, progress, path, sag, failAt, palette, brand, reducedMotion, part, hoverPart, onPart, onHoverPart, look } = props;
  const printing = stage === "printer";
  const geos = useBandGeometry(printing ? bands : NO_BANDS, sag);
  const [c0, c1] = useShades(brand.primary);
  const sheet = useSheetColor(palette);
  const target = printerTargets(props);
  const running = printing && status === "running";
  const finished = printing && status === "done";
  const shown = finished ? bands.length : running ? Math.floor(progress) : 0;
  const curIndex = Math.max(0, Math.min(bands.length - 1, Math.floor(progress)));
  const cur = bands[curIndex];
  const level = (id: PartId) => (part === id ? 2 : hoverPart === id ? 1 : 0);
  const frac = bands.length ? (finished ? 1 : running ? progress / bands.length : 0) : 0;
  const layerNow = finished ? layers : Math.min(layers, Math.floor(frac * layers) + (running ? 1 : 0));
  const light = look.shape === "compact";
  const shell = light ? { color: "#E7EAEE", metalness: 0.05, roughness: 0.55 } : { color: "#1E2024", metalness: 0.15, roughness: 0.55 };
  const trim = light ? { color: "#C9CED5", metalness: 0.1, roughness: 0.5 } : M.darkMetal;
  const ink = light ? "#0F1E45" : "#F4F6F8";
  const wordmark = useWordmark(look.wordmark, brand.primary, ink);
  const unitWord = useWordmark(look.unitLabel, brand.primary, ink, 120);
  const u = unitFrame(look);
  const open = part !== null && !running;
  /** The spool feeding right now: the color of the band being printed. */
  const feeding = (() => {
    if (look.slots < 2 || !printing) return 0;
    const c = bandColor(look, curIndex, bands.length);
    return Math.max(0, look.colors.indexOf(c ?? look.colors[0]));
  })();

  const bed = useRef<THREE.Group>(null);
  const beam = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const door = useRef<THREE.Group>(null);
  const lid = useRef<THREE.Group>(null);
  const spools = useRef<(THREE.Group | null)[]>([]);
  const started = useRef(false);
  const settled = useRef(false);
  const bentAt = useRef<{ x: number; z: number } | null>(null);
  const curve = useRef<Float32Array | null>(null);
  const tubes = useMemo(() => ({ feed: makeTube(), filament: makeTube() }), []);
  useEffect(
    () => () => {
      tubes.feed.dispose();
      tubes.filament.dispose();
    },
    [tubes]
  );

  useFrame(({ invalidate }, dt) => {
    // During a print the head follows the live progress; otherwise it eases to where it parks.
    const now = liveTarget(props, target);
    const lift = enclosedLift(now.z);
    const headX = THREE.MathUtils.clamp(now.x * U, -2.4, 2.4);
    const headZ = THREE.MathUtils.clamp(-now.bed, -2.2, 2.2);
    if (!running) settled.current = false;
    else if (!settled.current && bed.current && head.current && beam.current) {
      const off = Math.abs(bed.current.position.y - lift) + Math.abs(head.current.position.x - headX) + Math.abs(beam.current.position.z - headZ);
      settled.current = off < 0.04;
    }
    const snap = reducedMotion || (running && settled.current) || !started.current;
    started.current = true;
    const speed = running ? 9 : 5;
    const ease = (from: number, to: number, s = speed) => (snap ? to : THREE.MathUtils.damp(from, to, s, dt));
    if (bed.current) bed.current.position.y = ease(bed.current.position.y, lift);
    if (beam.current) beam.current.position.z = ease(beam.current.position.z, headZ);
    if (head.current) head.current.position.x = ease(head.current.position.x, headX);
    const still = reducedMotion || !started.current;
    if (door.current) door.current.rotation.y = still ? (open ? -1.75 : 0) : THREE.MathUtils.damp(door.current.rotation.y, open ? -1.75 : 0, 4, dt);
    if (lid.current) lid.current.rotation.x = still ? (open ? -1.05 : 0) : THREE.MathUtils.damp(lid.current.rotation.x, open ? -1.05 : 0, 4, dt);
    if (running && !reducedMotion) {
      const s = spools.current[feeding];
      if (s) s.rotation.x -= dt * 0.6;
    }
    // Drawing on demand between prints: keep frames coming until everything has eased into place.
    if (!running) {
      const off =
        (bed.current ? Math.abs(bed.current.position.y - lift) : 0) +
        (beam.current ? Math.abs(beam.current.position.z - headZ) : 0) +
        (head.current ? Math.abs(head.current.position.x - headX) : 0) +
        (door.current ? Math.abs(door.current.rotation.y - (open ? -1.75 : 0)) : 0) +
        (lid.current ? Math.abs(lid.current.rotation.x - (open ? -1.05 : 0)) : 0);
      if (off > 0.003) invalidate();
    }
    // The feed tube: from the unit, through the top, down into the head. Re-bent only when the head moves.
    const hx = head.current ? head.current.position.x : headX;
    const hz = beam.current ? beam.current.position.z : headZ;
    const at = (bentAt.current ??= { x: NaN, z: NaN });
    if (at.x !== hx || at.z !== hz) {
      at.x = hx;
      at.z = hz;
      const p = (curve.current ??= new Float32Array(12));
      const top = ENC.HEAD_Y + 1.92;
      if (look.lid) {
        // From the unit at the side, in through the right wall, over to the head.
        setCurve(p, ENC.W / 2 + 0.2, u.h + 0.1, u.pos[2], ENC.W / 2 - 0.3, top + 0.9, u.pos[2], hx + 0.6, top + 0.9, hz - 0.1, hx, top, hz - 0.12);
      } else {
        setCurve(p, 0.35, ENC.H + 0.1, -1.7, 0.35, ENC.H - 0.3, -1.4, hx + 0.1, top + 0.8, hz - 0.3, hx, top, hz - 0.12);
      }
      bendTube(tubes.feed, 0.05, p);
      bendTube(tubes.filament, 0.018, p);
    }
  });

  const halfW = ENC.W / 2;
  const halfD = ENC.D / 2;
  const wallH = ENC.H - ENC.BASE;
  const feedColor = look.colors[feeding] ?? brand.primary;

  return (
    <group>
      {/* Base: the electronics, with the name and the screen on its front */}
      <RoundedBox args={[ENC.W, ENC.BASE, ENC.D]} radius={light ? 0.18 : 0.06} position={[0, ENC.BASE / 2, 0]}>
        <meshStandardMaterial {...shell} />
      </RoundedBox>
      {wordmark && (
        <mesh position={[-halfW + 1.75, ENC.BASE / 2, halfD + 0.012]}>
          <planeGeometry args={[2.9, 2.9 * (160 / 1024)]} />
          <meshBasicMaterial map={wordmark} transparent toneMapped={false} />
        </mesh>
      )}
      <ControlBox
        mode={printing ? "print" : stage === "sliced" ? "sliced" : "model"}
        name={object.name}
        path={stage === "sliced" ? path : null}
        size={object.size}
        state={finished ? COPY.screen.done : running ? COPY.screen.printing : COPY.screen.ready}
        layerText={COPY.screen.layer(printing ? layerNow : layer + 1, layers)}
        percent={Math.round(frac * 100)}
        nozzleText={COPY.screen.nozzle(running ? NOZZLE_C : ROOM_C)}
        bedText={COPY.screen.bed(running ? BED_C : ROOM_C)}
        hot={running}
        palette={palette}
        accent={brand.primary}
        level={level("screen")}
        panel={ENC_SCREEN}
      />
      {printing && <PartHit id="screen" position={ENC_SCREEN} size={[1.1, 0.8, 0.3]} onPart={onPart} onHoverPart={onHoverPart} />}

      {/* Corner posts, the back wall and the top frame */}
      {[
        [-halfW + ENC.POST / 2, -halfD + ENC.POST / 2],
        [halfW - ENC.POST / 2, -halfD + ENC.POST / 2],
        [-halfW + ENC.POST / 2, halfD - ENC.POST / 2],
        [halfW - ENC.POST / 2, halfD - ENC.POST / 2],
      ].map(([x, z]) => (
        <RoundedBox key={`${x}${z}`} args={[ENC.POST, wallH, ENC.POST]} radius={0.03} position={[x, ENC.BASE + wallH / 2, z]}>
          <meshStandardMaterial {...shell} />
        </RoundedBox>
      ))}
      <mesh position={[0, ENC.BASE + wallH / 2, -halfD + 0.04]}>
        <boxGeometry args={[ENC.W - 0.1, wallH, 0.06]} />
        <meshStandardMaterial {...shell} />
      </mesh>
      {[-halfD + 0.08, halfD - 0.08].map((z) => (
        <mesh key={z} position={[0, ENC.H - 0.08, z]}>
          <boxGeometry args={[ENC.W, 0.16, 0.16]} />
          <meshStandardMaterial {...shell} />
        </mesh>
      ))}
      {[-halfW + 0.08, halfW - 0.08].map((x) => (
        <mesh key={x} position={[x, ENC.H - 0.08, 0]}>
          <boxGeometry args={[0.16, 0.16, ENC.D]} />
          <meshStandardMaterial {...shell} />
        </mesh>
      ))}
      {/* Glass sides */}
      {[-halfW + 0.05, halfW - 0.05].map((x) => (
        <mesh key={x} position={[x, ENC.BASE + wallH / 2, 0]}>
          <boxGeometry args={[0.03, wallH - 0.2, ENC.D - 0.3]} />
          <meshStandardMaterial {...GLASS} />
        </mesh>
      ))}
      {/* A light strip under the front of the top, lighting the bed */}
      <mesh position={[0, ENC.H - 0.2, halfD - 0.25]}>
        <boxGeometry args={[ENC.W - 0.8, 0.04, 0.08]} />
        <meshBasicMaterial color={glow("#FFF4E0", 1.6)} toneMapped={false} />
      </mesh>
      <pointLight position={[0, ENC.H - 0.5, 1.2]} intensity={6} distance={9} color="#FFF4E0" />

      {/* The glass lid, hinged at the back */}
      <group ref={lid} position={[0, ENC.H, -halfD + 0.1]}>
        <mesh position={[0, 0.02, halfD - 0.1]}>
          <boxGeometry args={[ENC.W - 0.3, 0.03, ENC.D - 0.3]} />
          <meshStandardMaterial {...GLASS} />
        </mesh>
      </group>

      {/* The glass door, hinged on the left */}
      <group ref={door} position={[-halfW + ENC.POST, ENC.BASE + 0.05, halfD - 0.02]}>
        <mesh position={[(ENC.W - ENC.POST * 2) / 2, (wallH - 0.25) / 2, 0]}>
          <boxGeometry args={[ENC.W - ENC.POST * 2, wallH - 0.25, 0.035]} />
          <meshStandardMaterial {...GLASS} />
        </mesh>
        <RoundedBox args={[0.08, 1.2, 0.1]} radius={0.03} position={[ENC.W - ENC.POST * 2 - 0.3, wallH / 2, 0.08]}>
          <meshStandardMaterial {...trim} />
        </RoundedBox>
      </group>

      {/* Lead screws at the back corners: they lower the bed a layer at a time */}
      {[
        [-halfW + 0.55, -halfD + 0.55],
        [halfW - 0.55, -halfD + 0.55],
        [0, -halfD + 0.35],
      ].map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, ENC.BASE + (ENC_BEAM_Y - ENC.BASE) / 2, z]}>
          <cylinderGeometry args={[0.05, 0.05, ENC_BEAM_Y - ENC.BASE, 10]} />
          <meshStandardMaterial {...M.steel} />
        </mesh>
      ))}

      {/* The bed, lowering as the print grows */}
      <group ref={bed}>
        <Bed accent={brand.accent} sheet={sheet} signal={palette.signal} level={level("bed")} />
        {printing && <PartHit id="bed" position={[0, BED_TOP - 0.14, 0]} size={[4.7, 0.34, 4.7]} onPart={onPart} onHoverPart={onHoverPart} />}
        {!printing && <PreviewStand {...props} />}
        <group position={[0, BED_TOP, 0]} scale={U}>
          {bands.map((b, i) =>
            i < shown ? (
              <group key={`${b.index}-${b.z0}`} position={[0, b.z0, 0]}>
                <SliceMesh geo={geos[i]} color={bandColor(look, i, bands.length) ?? (i % 2 ? c1 : c0)} riskColor={palette.danger} supportColor={palette.muted} />
              </group>
            ) : null
          )}
          {running && cur && <PrintingLines path={path} live={props.live} band={curIndex} y={cur.z1} color={feedColor} />}
          {failAt >= 0 && shown > failAt + 1 && <Strings color={palette.danger} />}
        </group>
      </group>

      {/* Side rails, and the beam that slides front to back on them carrying the head */}
      {[-halfW + 0.35, halfW - 0.35].map((x) => (
        <mesh key={x} position={[x, ENC_BEAM_Y, 0]}>
          <boxGeometry args={[0.16, 0.18, ENC.D - 0.5]} />
          <meshStandardMaterial {...M.aluminum} />
        </mesh>
      ))}
      <group ref={beam}>
        <mesh position={[0, ENC_BEAM_Y, BEAM_Z]}>
          <boxGeometry args={[ENC.W - 0.7, 0.22, 0.26]} />
          <meshStandardMaterial {...M.darkMetal} />
        </mesh>
        {[-halfW + 0.35, halfW - 0.35].map((x) => (
          <RoundedBox key={x} args={[0.34, 0.3, 0.5]} radius={0.04} position={[x, ENC_BEAM_Y, BEAM_Z]}>
            <meshStandardMaterial {...M.blackPlastic} />
          </RoundedBox>
        ))}
        <group ref={head} position={[0, ENC.HEAD_Y, 0]}>
          <Hotend hot={running} accent={brand.accent} signal={palette.signal} level={level("nozzle")} />
          {printing && <PartHit id="nozzle" position={[0.06, 0.92, -0.1]} size={[1.05, 1.95, 1.0]} onPart={onPart} onHoverPart={onHoverPart} />}
        </group>
      </group>

      {/* Filament: from its spool in the unit, through the clear feed tube, into the head */}
      <mesh geometry={tubes.filament} frustumCulled={false}>
        <meshStandardMaterial color={feedColor} roughness={0.45} />
      </mesh>
      <mesh geometry={tubes.feed} frustumCulled={false}>
        <meshStandardMaterial color="#F4F6F7" transparent opacity={0.38} roughness={0.25} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>

      {/* The multicolor unit: a spool behind each window, with its name on the front */}
      <group position={u.pos} rotation={[0, u.rot, 0]}>
        {/* The back half is solid; the front half is a bay with a see-through lid, so the spools show */}
        <RoundedBox args={[u.w, u.h, u.d * 0.45]} radius={light ? 0.16 : 0.08} position={[0, u.h / 2, -u.d * 0.275]}>
          <meshStandardMaterial {...shell} />
        </RoundedBox>
        <mesh position={[0, 0.06, u.d * 0.22]}>
          <boxGeometry args={[u.w, 0.12, u.d * 0.56]} />
          <meshStandardMaterial {...shell} />
        </mesh>
        {[-u.w / 2 + 0.06, u.w / 2 - 0.06].map((x) => (
          <mesh key={x} position={[x, u.h / 2, u.d * 0.22]}>
            <boxGeometry args={[0.12, u.h, u.d * 0.56]} />
            <meshStandardMaterial {...shell} />
          </mesh>
        ))}
        <mesh position={[0, u.h - 0.03, u.d * 0.22]}>
          <boxGeometry args={[u.w - 0.2, 0.04, u.d * 0.56]} />
          <meshStandardMaterial {...GLASS} opacity={0.25} />
        </mesh>
        <mesh position={[0, u.h / 2 + 0.06, u.d / 2 - 0.01]}>
          <planeGeometry args={[u.w - 0.2, u.h - 0.3]} />
          <meshStandardMaterial {...GLASS} opacity={0.18} />
        </mesh>
        {look.colors.map((c, i) => {
          const x = (i - (look.slots - 1) / 2) * 1.05;
          return (
            <group key={i} position={[x, u.h / 2 + 0.05, u.d * 0.2]}>
              <group
                ref={(g) => {
                  spools.current[i] = g;
                }}
              >
                <group rotation={[0, 0, Math.PI / 2]}>
                  <mesh>
                    <cylinderGeometry args={[0.42, 0.42, 0.5, 32]} />
                    <meshStandardMaterial color={c} roughness={0.45} />
                  </mesh>
                  {[-0.27, 0.27].map((y) => (
                    <mesh key={y} position={[0, y, 0]}>
                      <cylinderGeometry args={[0.47, 0.47, 0.03, 32]} />
                      <meshStandardMaterial {...M.blackPlastic} transparent opacity={0.85} />
                    </mesh>
                  ))}
                </group>
              </group>
            </group>
          );
        })}
        {unitWord && (
          <mesh position={[0, u.h + 0.012, -u.d * 0.275]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[Math.min(u.w - 0.3, 2.4), Math.min(u.w - 0.3, 2.4) * (120 / 1024)]} />
            <meshBasicMaterial map={unitWord} transparent toneMapped={false} />
          </mesh>
        )}
        <UnitHalo w={u.w} h={u.h} d={u.d} signal={palette.signal} level={level("spool")} />
        {printing && <PartHit id="spool" position={[0, u.h / 2, 0]} size={[u.w, u.h, u.d]} onPart={onPart} onHoverPart={onHoverPart} />}
      </group>
    </group>
  );
}

/** A lit edge along the front of the unit while it's hovered or its card is open. */
function UnitHalo({ w, h, d, signal, level }: { w: number; h: number; d: number; signal: string; level: number }) {
  const ring = useGlow(signal, level === 2 ? 2.1 : 1.4);
  if (level === 0) return null;
  return (
    <group position={[0, 0, d / 2 + 0.03]}>
      {[0.02, h - 0.02].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <boxGeometry args={[w, 0.035, 0.02]} />
          <meshBasicMaterial color={ring} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}
