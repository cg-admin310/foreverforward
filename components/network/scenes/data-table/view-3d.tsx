"use client";

// Ask the table, in 3D: a community center sign-up desk in front of a big
// wall screen that shows the sign-up table, with a filing cabinet off to the
// side (the old way). The screen shows the learner's question as the query a
// database would run, and only the columns it asks for. Tap a column header
// on the screen to sort, tap a row to see what a row is, tap the cabinet to
// open it. The question itself is built in the side panel.
//
// Tapping a header sorts; a label under the screen says so (there's no hover
// on a phone). On a phone held upright the Diagram opens first, because the
// wall screen's rows are too small to read there.
//
// The stage draws only while something is settling (rows gliding, the drawer
// sliding), then stops: nothing here moves on its own.
//
// The screen's frame (title, query, headers, stripes) is one canvas, redrawn
// only when the question changes or the pointer moves onto something new. The
// twelve rows are printed onto a second canvas (again when the shown columns
// change) and each row is its own small plane cut from it, so rows can glide
// to their new places when the table is sorted and fade out when a condition
// or the limit leaves them out.

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { Pill3D, Stage3D, StageFloor, type SceneLabel } from "../stage-3d";
import { M, PlankFloor, glow } from "../kit";
import type { ScenePalette } from "../theme";
import { COLUMNS, ROWS, type ColumnId } from "./model";
import { cellText } from "./view-flat";
import { COPY } from "./copy";
import type { TableViewProps } from "./index";

// The screen, in canvas pixels and in the world.
const CW = 2048;
const CH = 1152;
const SW = 7.2;
const SH = (SW * CH) / CW;
// High enough that the desk laptop in front never covers the bottom row.
const SCREEN: [number, number, number] = [0, 2.95, -2.9];
const ROWS_Y = 334;
const ROW_H = 66;
const COL_X: Record<ColumnId, [number, number]> = {
  name: [56, 500],
  age: [576, 300],
  team: [896, 400],
  signed: [1316, 400],
  paid: [1736, 260],
};

const CABINET: [number, number, number] = [4.6, 0, -1.6];
const DESK: [number, number, number] = [-2.7, 0, 0.5];

const SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const font = (weight: number, size: number) => `${weight} ${size}px ${SANS}`;

/** Canvas pixels on the screen to a point in the world, just in front of the glass. */
const px = (x: number, y: number): [number, number, number] => [SCREEN[0] - SW / 2 + (x / CW) * SW, SCREEN[1] + SH / 2 - (y / CH) * SH, SCREEN[2] + 0.02];
const slotY = (slot: number) => px(0, ROWS_Y + slot * ROW_H + ROW_H / 2)[1];

function setCursor(on: boolean) {
  document.body.style.cursor = on ? "pointer" : "";
}

/* ----------------------------------------------------------------------------
 * Drawing
 * ------------------------------------------------------------------------- */

interface Hit {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

type ScreenState = Pick<TableViewProps, "query" | "sql" | "visible" | "palette" | "locked"> & {
  hover: string | null;
};

const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

/**
 * The query in its box: one line in the biggest type that fits, or two lines
 * in small type for a long question (the second cut short with an ellipsis
 * only if even that doesn't fit). Sets the font it chose.
 */
function fitSql(ctx: CanvasRenderingContext2D, sql: string, max: number): string[] {
  for (let size = 36; size >= 26; size -= 2) {
    ctx.font = `700 ${size}px ${MONO}`;
    if (ctx.measureText(sql).width <= max) return [sql];
  }
  ctx.font = `700 26px ${MONO}`;
  const words = sql.split(" ");
  let first = "";
  while (words.length && ctx.measureText(first ? `${first} ${words[0]}` : words[0]).width <= max) {
    first = first ? `${first} ${words.shift()}` : words.shift()!;
  }
  let second = words.join(" ");
  if (ctx.measureText(second).width > max) {
    while (second.length > 8 && ctx.measureText(`${second}…`).width > max) second = second.slice(0, -1);
    second = `${second}…`;
  }
  return [first, second];
}

function drawScreen(canvas: HTMLCanvasElement, s: ScreenState): Hit[] {
  const ctx = canvas.getContext("2d");
  if (!ctx) return [];
  const { palette } = s;
  const hits: Hit[] = [];
  ctx.globalAlpha = 1;
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.fillStyle = palette.panel;
  ctx.fillRect(0, 0, CW, CH);

  // Title bar
  ctx.fillStyle = palette.text;
  ctx.font = font(800, 58);
  ctx.fillText(COPY.table.name, 56, 84);
  ctx.textAlign = "right";
  ctx.fillStyle = palette.muted;
  ctx.font = font(600, 36);
  ctx.fillText(COPY.table.today, CW - 52, 80);
  ctx.textAlign = "left";

  // The question, as the query a database would run
  roundRect(ctx, 40, 132, CW - 500, 76, 16);
  ctx.fillStyle = palette.bg;
  ctx.fill();
  ctx.fillStyle = palette.signal;
  ctx.textBaseline = "middle";
  const lines = fitSql(ctx, s.sql, CW - 548);
  lines.forEach((line, i) => ctx.fillText(line, 64, lines.length === 1 ? 172 : 154 + i * 36));
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "right";
  ctx.fillStyle = palette.muted;
  ctx.font = font(600, 34);
  ctx.fillText(COPY.table.showing(s.visible.length, ROWS.length), CW - 52, 182);
  ctx.textAlign = "left";

  // Column headers, with each column's type underneath
  ctx.fillStyle = palette.raised;
  ctx.fillRect(0, 222, CW, 104);
  const sort = s.query.sort;
  for (const c of COLUMNS) {
    if (!s.query.show.includes(c.id)) continue;
    const [cx, cw] = COL_X[c.id];
    const on = sort?.col === c.id;
    const hot = s.hover === `col:${c.id}`;
    if (hot) {
      ctx.fillStyle = palette.line;
      ctx.fillRect(cx - 20, 222, cw, 104);
    }
    ctx.fillStyle = on ? palette.signal : palette.text;
    ctx.font = font(800, 46);
    const label = COPY.columns[c.id];
    ctx.fillText(label, cx, 272);
    const lw = ctx.measureText(label).width;
    // Sort arrow: up for smallest first, down for largest first; faint on the others.
    ctx.globalAlpha = on ? 1 : hot ? 0.8 : 0.35;
    ctx.fillStyle = on ? palette.signal : palette.muted;
    const ax = cx + lw + 30;
    ctx.beginPath();
    if (!on || sort?.dir === "asc") {
      ctx.moveTo(ax - 12, 266);
      ctx.lineTo(ax + 12, 266);
      ctx.lineTo(ax, 246);
    } else {
      ctx.moveTo(ax - 12, 250);
      ctx.lineTo(ax + 12, 250);
      ctx.lineTo(ax, 270);
    }
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = palette.muted;
    ctx.font = font(600, 30);
    ctx.fillText(COPY.types[c.type], cx, 312);
    hits.push({ id: `col:${c.id}`, x: cx - 20, y: 222, w: cw, h: 104 });
  }

  // Row stripes, one per shown row
  for (let i = 0; i < s.visible.length; i++) {
    if (i % 2 === 0) continue;
    ctx.fillStyle = palette.raised;
    ctx.globalAlpha = 0.55;
    ctx.fillRect(0, ROWS_Y + i * ROW_H, CW, ROW_H);
    ctx.globalAlpha = 1;
  }
  if (s.visible.length === 0) {
    ctx.fillStyle = palette.muted;
    ctx.font = font(600, 40);
    ctx.textAlign = "center";
    ctx.fillText(COPY.table.none, CW / 2, ROWS_Y + 120);
    ctx.textAlign = "left";
  }
  return hits;
}

/** Every row printed once, top to bottom in data order, on a clear background: only the columns the question shows. */
function drawRows(palette: ScenePalette, show: ColumnId[]): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = CW;
  canvas.height = ROW_H * ROWS.length;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.textBaseline = "middle";
  ROWS.forEach((r, i) => {
    const y = i * ROW_H + ROW_H / 2 + 2;
    for (const c of COLUMNS) {
      if (!show.includes(c.id)) continue;
      const [cx] = COL_X[c.id];
      ctx.fillStyle = c.id === "paid" && !r.paid ? palette.muted : palette.text;
      ctx.font = font(c.id === "name" ? 700 : 600, 50);
      ctx.fillText(cellText(r, c.id), cx, y);
    }
  });
  return canvas;
}

/* ----------------------------------------------------------------------------
 * The scene
 * ------------------------------------------------------------------------- */

export default function Table3D(props: TableViewProps) {
  const { palette, brand, visible, cabinetOpen, locked, reducedMotion, onCabinet } = props;
  const [hover, setHover] = useState<string | null>(null);
  const [row, setRow] = useState<string | null>(null);
  const [cabinetHot, setCabinetHot] = useState(false);
  // Never leave the pointer cursor behind when the view goes away.
  useEffect(() => () => setCursor(false), []);
  // Draw while rows glide and the drawer slides, then rest.
  const changeKey = `${props.sql}|${cabinetOpen}|${hover}|${row}|${cabinetHot}|${locked}`;
  const [settledKey, setSettledKey] = useState<string | null>(null);
  const settling = settledKey !== changeKey;
  useEffect(() => {
    const t = window.setTimeout(() => setSettledKey(changeKey), 1400);
    return () => window.clearTimeout(t);
  }, [changeKey]);

  const labels: SceneLabel[] = [
    {
      id: "cabinet",
      position: [CABINET[0], 2.1, CABINET[2]],
      content: (
        <Pill3D color={palette.text} border={cabinetOpen || cabinetHot ? palette.signal : undefined}>
          {cabinetOpen ? COPY.stage.cabinetOpen : COPY.stage.cabinet}
        </Pill3D>
      ),
    },
  ];
  if (hover?.startsWith("col:") && !locked) {
    const col = hover.slice(4) as ColumnId;
    const [cx, cw] = COL_X[col];
    labels.push({
      id: `head-${col}`,
      position: px(cx - 20 + cw / 2, 206),
      priority: 2,
      content: (
        <Pill3D color={palette.text} border={palette.signal}>
          {COPY.stage.sortBy(COPY.columns[col])}
        </Pill3D>
      ),
    });
  }
  if (!locked) {
    // Always there, under the screen: how to sort, for a finger as well as a mouse.
    labels.push({
      id: "tap-to-sort",
      position: px(CW / 2, CH + 40),
      priority: 1,
      content: <Pill3D color={palette.muted}>{COPY.stage.tapToSort}</Pill3D>,
    });
  }
  const slot = row ? visible.findIndex((r) => r.id === row) : -1;
  if (row && slot >= 0) {
    const p = px(CW - 40, 0);
    labels.push({
      id: `row-${row}`,
      position: [p[0] + 0.15, slotY(slot), p[2]],
      content: (
        <Pill3D color={palette.text} border={palette.signal}>
          {COPY.stage.oneRow}
        </Pill3D>
      ),
    });
  }

  return (
    <Stage3D
      palette={palette}
      label={COPY.stage.label(visible.length, props.sql)}
      camera={[0.4, 2.6, 6.4]}
      target={[0.3, 2.35, -1.2]}
      fov={42}
      minDistance={3.5}
      maxDistance={14}
      maxPolar={1.5}
      labels={labels}
      onMiss={() => setRow(null)}
      shadow={{ y: 0, size: 14, opacity: 0.5 }}
      animating={settling}
    >
      <StageFloor radius={11} color={palette.panel} y={-0.002} />
      <PlankFloor size={[15, 12]} position={[0, 0.002, 2.6]} />
      <Wall palette={palette} />
      <WallScreen {...props} hover={hover} onHover={setHover} />
      <TableRows {...props} hotRow={row} onRow={setRow} />
      <Desk palette={palette} accent={brand.primary} />
      <Cabinet open={cabinetOpen} hot={cabinetHot} reducedMotion={reducedMotion} palette={palette} onHot={setCabinetHot} onPick={onCabinet} />
    </Stage3D>
  );
}

/* ----------------------------------------------------------------------------
 * The wall and its screen
 * ------------------------------------------------------------------------- */

function Wall({ palette }: { palette: ScenePalette }) {
  return (
    <group position={[0, 0, -3.2]}>
      <mesh position={[0, 3, 0]}>
        <planeGeometry args={[15, 6]} />
        <meshStandardMaterial color={palette.raised} roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.06, 0.02]}>
        <boxGeometry args={[15, 0.12, 0.04]} />
        <meshStandardMaterial {...M.darkMetal} />
      </mesh>
    </group>
  );
}

function WallScreen({
  query,
  sql,
  visible,
  palette,
  locked,
  onSort,
  hover,
  onHover,
}: TableViewProps & { hover: string | null; onHover: (id: string | null) => void }) {
  const tex = useRef<THREE.CanvasTexture>(null);
  const hits = useRef<Hit[]>([]);
  const canvas = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = CW;
    c.height = CH;
    return c;
  }, []);

  useEffect(() => {
    hits.current = drawScreen(canvas, { query, sql, visible, palette, locked, hover });
    if (tex.current) tex.current.needsUpdate = true;
  }, [canvas, query, sql, visible, palette, locked, hover]);

  const hitAt = (e: { uv?: THREE.Vector2 }): Hit | null => {
    if (!e.uv) return null;
    const x = e.uv.x * CW;
    const y = (1 - e.uv.y) * CH;
    return hits.current.find((h) => x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) ?? null;
  };

  return (
    <group position={SCREEN}>
      {/* Bezel and wall mount */}
      <RoundedBox args={[SW + 0.18, SH + 0.18, 0.1]} radius={0.03} smoothness={3} position={[0, 0, -0.06]}>
        <meshStandardMaterial {...M.blackPlastic} />
      </RoundedBox>
      <mesh position={[0, -SH / 2 - 0.06, -0.005]}>
        <boxGeometry args={[0.5, 0.02, 0.02]} />
        <meshBasicMaterial color={glow(palette.signal, 1.4)} toneMapped={false} />
      </mesh>
      <mesh
        onPointerMove={(e: ThreeEvent<PointerEvent>) => {
          const h = hitAt(e);
          const id = h && !locked ? h.id : null;
          if (id !== hover) onHover(id);
          setCursor(!!id);
        }}
        onPointerOut={() => {
          onHover(null);
          setCursor(false);
        }}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          if (e.delta > 6 || locked) return;
          const h = hitAt(e);
          if (!h) return;
          e.stopPropagation();
          if (h.id.startsWith("col:")) onSort(h.id.slice(4) as ColumnId);
        }}
      >
        <planeGeometry args={[SW, SH]} />
        <meshBasicMaterial toneMapped={false}>
          <canvasTexture ref={tex} attach="map" args={[canvas]} colorSpace={THREE.SRGBColorSpace} anisotropy={8} />
        </meshBasicMaterial>
      </mesh>
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * The rows: each one glides to its slot, and fades when a filter hides it
 * ------------------------------------------------------------------------- */

function TableRows({
  query,
  ordered,
  visible,
  palette,
  reducedMotion,
  hotRow,
  onRow,
}: TableViewProps & { hotRow: string | null; onRow: (id: string | null) => void }) {
  const meshes = useRef<(THREE.Mesh | null)[]>([]);
  const highlight = useRef<THREE.Mesh>(null);
  // Reprinted when the question shows different columns.
  const showKey = query.show.join(",");
  const atlas = useMemo(() => {
    const t = new THREE.CanvasTexture(drawRows(palette, showKey.split(",") as ColumnId[]));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, [palette, showKey]);
  // One plane per row, its UVs cut to that row's strip of the atlas.
  const geometries = useMemo(
    () =>
      ROWS.map((_, i) => {
        const g = new THREE.PlaneGeometry(SW, (ROW_H / CH) * SH);
        const uv = g.attributes.uv as THREE.BufferAttribute;
        const top = 1 - i / ROWS.length;
        const bottom = 1 - (i + 1) / ROWS.length;
        uv.setXY(0, 0, top);
        uv.setXY(1, 1, top);
        uv.setXY(2, 0, bottom);
        uv.setXY(3, 1, bottom);
        return g;
      }),
    []
  );
  useEffect(() => () => atlas.dispose(), [atlas]);
  useEffect(() => () => geometries.forEach((g) => g.dispose()), [geometries]);

  // Where each row should be: its slot among the shown rows, or (hidden) its
  // slot in the full sorted order, faded out.
  const slots = new Map<string, { y: number; on: boolean }>();
  ordered.forEach((r, i) => slots.set(r.id, { y: slotY(i), on: false }));
  visible.forEach((r, i) => slots.set(r.id, { y: slotY(i), on: true }));
  const hotSlot = hotRow ? visible.findIndex((r) => r.id === hotRow) : -1;

  // Start every row in place; from then on useFrame owns their positions.
  useLayoutEffect(() => {
    ROWS.forEach((r, i) => {
      const m = meshes.current[i];
      const s = slots.get(r.id);
      if (!m || !s) return;
      m.position.y = s.y;
      (m.material as THREE.MeshBasicMaterial).opacity = s.on ? 1 : 0;
      m.visible = s.on;
    });
    // Placed once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useFrame((_, dt) => {
    const k = reducedMotion ? 1 : 1 - Math.exp(-dt * 8);
    ROWS.forEach((r, i) => {
      const m = meshes.current[i];
      const s = slots.get(r.id);
      if (!m || !s) return;
      const mat = m.material as THREE.MeshBasicMaterial;
      m.position.y += (s.y - m.position.y) * k;
      mat.opacity += ((s.on ? 1 : 0) - mat.opacity) * k;
      m.visible = mat.opacity > 0.02;
    });
    const h = highlight.current;
    if (h) {
      h.visible = hotSlot >= 0;
      if (hotSlot >= 0) h.position.y = slotY(hotSlot);
    }
  });

  const z = SCREEN[2] + 0.004;
  return (
    <group>
      <mesh ref={highlight} position={[SCREEN[0], 0, z - 0.002]} visible={false} raycast={() => null}>
        <planeGeometry args={[SW, (ROW_H / CH) * SH]} />
        <meshBasicMaterial color={palette.signal} transparent opacity={0.2} toneMapped={false} depthWrite={false} />
      </mesh>
      {ROWS.map((r, i) => (
        <mesh
          key={r.id}
          ref={(el) => void (meshes.current[i] = el)}
          geometry={geometries[i]}
          position={[SCREEN[0], 0, z]}
          onClick={(e: ThreeEvent<MouseEvent>) => {
            if (e.delta > 6 || !slots.get(r.id)?.on) return;
            e.stopPropagation();
            onRow(hotRow === r.id ? null : r.id);
          }}
          onPointerOver={(e: ThreeEvent<PointerEvent>) => {
            if (!slots.get(r.id)?.on) return;
            e.stopPropagation();
            setCursor(true);
          }}
          onPointerMove={(e: ThreeEvent<PointerEvent>) => {
            // Keep the screen underneath from taking the pointer back.
            if (slots.get(r.id)?.on) e.stopPropagation();
          }}
          onPointerOut={() => setCursor(false)}
        >
          <meshBasicMaterial map={atlas} transparent toneMapped={false} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * The sign-up desk
 * ------------------------------------------------------------------------- */

function Desk({ palette, accent }: { palette: ScenePalette; accent: string }) {
  const screenGlow = useMemo(() => glow(palette.signal, 1.1), [palette.signal]);
  return (
    <group position={DESK} rotation={[0, 0.25, 0]}>
      {/* Counter: laminate body, wood top, a trim in the sponsor's color */}
      <RoundedBox args={[2.8, 0.95, 0.7]} radius={0.03} smoothness={2} position={[0, 0.475, 0]}>
        <meshStandardMaterial color="#D9D5CC" roughness={0.6} />
      </RoundedBox>
      <RoundedBox args={[2.95, 0.06, 0.82]} radius={0.02} smoothness={2} position={[0, 0.98, 0]}>
        <meshStandardMaterial {...M.wood} />
      </RoundedBox>
      <mesh position={[0, 0.78, 0.352]}>
        <boxGeometry args={[2.8, 0.07, 0.01]} />
        <meshStandardMaterial color={accent} roughness={0.45} />
      </mesh>
      {/* Laptop, open toward the sign-up side */}
      <group position={[0.55, 1.01, -0.02]} rotation={[0, Math.PI + 0.3, 0]}>
        <RoundedBox args={[0.52, 0.025, 0.36]} radius={0.008} position={[0, 0.0125, 0]}>
          <meshStandardMaterial {...M.aluminum} />
        </RoundedBox>
        <group position={[0, 0.025, -0.17]} rotation={[-0.3, 0, 0]}>
          <RoundedBox args={[0.52, 0.34, 0.016]} radius={0.008} position={[0, 0.17, 0]}>
            <meshStandardMaterial {...M.aluminum} />
          </RoundedBox>
          <mesh position={[0, 0.17, 0.009]}>
            <planeGeometry args={[0.47, 0.29]} />
            <meshBasicMaterial color={palette.panel} toneMapped={false} />
          </mesh>
          {[0.08, 0.02, -0.04].map((y) => (
            <mesh key={y} position={[0, 0.17 + y, 0.01]}>
              <planeGeometry args={[0.38, 0.025]} />
              <meshBasicMaterial color={y === 0.08 ? screenGlow : palette.line} toneMapped={false} />
            </mesh>
          ))}
        </group>
      </group>
      {/* Clipboard with a sign-up sheet, and a pen */}
      <group position={[-0.5, 1.012, 0.12]} rotation={[0, 0.2, 0]}>
        <mesh>
          <boxGeometry args={[0.3, 0.012, 0.42]} />
          <meshStandardMaterial color="#7A5A3C" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.008, 0.02]}>
          <boxGeometry args={[0.26, 0.004, 0.34]} />
          <meshStandardMaterial color="#EDF1F9" roughness={0.9} />
        </mesh>
        {[-0.1, -0.05, 0, 0.05, 0.1].map((z) => (
          <mesh key={z} position={[-0.02, 0.0105, z + 0.02]}>
            <boxGeometry args={[0.18, 0.001, 0.006]} />
            <meshStandardMaterial color="#9A9A9A" />
          </mesh>
        ))}
        <mesh position={[0, 0.016, -0.18]}>
          <boxGeometry args={[0.12, 0.02, 0.04]} />
          <meshStandardMaterial {...M.steel} />
        </mesh>
        <mesh position={[0.11, 0.02, 0.02]} rotation={[Math.PI / 2, 0, 0.5]}>
          <cylinderGeometry args={[0.007, 0.007, 0.15, 8]} />
          <meshStandardMaterial {...M.blackPlastic} />
        </mesh>
      </group>
      {/* Table tent in the sponsor's color */}
      <group position={[-1.1, 1.01, 0.18]} rotation={[0, 0.3, 0]}>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[0, 0.07, s * 0.03]} rotation={[s * 0.4, 0, 0]}>
            <boxGeometry args={[0.32, 0.16, 0.004]} />
            <meshStandardMaterial color={accent} roughness={0.5} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * The filing cabinet: the old way
 * ------------------------------------------------------------------------- */

const DRAWER_H = 0.38;
const CAB_W = 0.78;
const CAB_D = 0.85;
const PAINT = { color: "#9AA0A6", metalness: 0.45, roughness: 0.45 } as const;

function Cabinet({
  open,
  hot,
  reducedMotion,
  palette,
  onHot,
  onPick,
}: {
  open: boolean;
  hot: boolean;
  reducedMotion: boolean;
  palette: ScenePalette;
  onHot: (on: boolean) => void;
  onPick: () => void;
}) {
  const drawer = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    const g = drawer.current;
    if (!g) return;
    const goal = open ? 0.55 : 0;
    g.position.z = reducedMotion ? goal : g.position.z + (goal - g.position.z) * (1 - Math.exp(-dt * 7));
  });
  const rows = [0, 1, 2, 3];
  return (
    <group
      position={CABINET}
      rotation={[0, -0.45, 0]}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        if (e.delta > 6) return;
        e.stopPropagation();
        onPick();
      }}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        onHot(true);
        setCursor(true);
      }}
      onPointerOut={() => {
        onHot(false);
        setCursor(false);
      }}
    >
      {/* Carcass */}
      <RoundedBox args={[CAB_W, 4 * DRAWER_H + 0.16, CAB_D]} radius={0.015} smoothness={2} position={[0, (4 * DRAWER_H + 0.16) / 2, 0]}>
        <meshStandardMaterial {...PAINT} />
      </RoundedBox>
      {/* Three closed drawers, and the top one that opens */}
      {rows.map((i) => {
        const y = 0.1 + i * DRAWER_H + DRAWER_H / 2;
        const front = (
          <>
            <RoundedBox args={[CAB_W - 0.05, DRAWER_H - 0.03, 0.03]} radius={0.01} smoothness={2} position={[0, 0, CAB_D / 2 + 0.01]}>
              <meshStandardMaterial {...PAINT} roughness={0.38} />
            </RoundedBox>
            <mesh position={[0, 0.03, CAB_D / 2 + 0.045]}>
              <boxGeometry args={[0.26, 0.035, 0.03]} />
              <meshStandardMaterial {...M.steel} />
            </mesh>
            <mesh position={[0, 0.11, CAB_D / 2 + 0.027]}>
              <planeGeometry args={[0.16, 0.06]} />
              <meshStandardMaterial color="#EDF1F9" roughness={0.9} />
            </mesh>
          </>
        );
        if (i < 3) return <group key={i} position={[0, y, 0]}>{front}</group>;
        return (
          <group key={i} position={[0, y, 0]}>
            <group ref={drawer}>
              {front}
              {/* The drawer box and the folders in it */}
              <mesh position={[0, -0.02, 0.05]}>
                <boxGeometry args={[CAB_W - 0.1, DRAWER_H - 0.1, CAB_D - 0.12]} />
                <meshStandardMaterial {...M.darkMetal} />
              </mesh>
              {Array.from({ length: 7 }, (_, k) => (
                <mesh key={k} position={[(k % 2) * 0.02 - 0.01, 0.07 + (k % 3) * 0.012, -0.22 + k * 0.08]} rotation={[0.08 * ((k % 3) - 1), 0, 0]}>
                  <boxGeometry args={[CAB_W - 0.16, 0.26, 0.01]} />
                  <meshStandardMaterial color={k % 3 === 0 ? "#E3CF97" : "#D8C28A"} roughness={0.85} />
                </mesh>
              ))}
            </group>
          </group>
        );
      })}
      {/* Paper notes piled on top, and a mug */}
      {Array.from({ length: 6 }, (_, k) => (
        <mesh key={k} position={[-0.1 + (k % 3) * 0.08, 4 * DRAWER_H + 0.165 + k * 0.004, -0.08 + (k % 2) * 0.12]} rotation={[-Math.PI / 2, 0, (k - 2.5) * 0.35]}>
          <planeGeometry args={[k % 3 === 1 ? 0.18 : 0.24, k % 3 === 1 ? 0.18 : 0.3]} />
          <meshStandardMaterial color={k % 3 === 1 ? "#F4E49A" : "#EDF1F9"} roughness={0.9} side={THREE.DoubleSide} />
        </mesh>
      ))}
      <mesh position={[0.24, 4 * DRAWER_H + 0.22, 0.2]}>
        <cylinderGeometry args={[0.05, 0.045, 0.11, 18]} />
        <meshStandardMaterial {...M.whitePlastic} />
      </mesh>
      {/* Answers on hover: a ring on the floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0.1]} raycast={() => null}>
        <ringGeometry args={[0.72, 0.78, 48]} />
        <meshBasicMaterial color={palette.signal} transparent opacity={hot || open ? 0.85 : 0.18} toneMapped={false} depthWrite={false} />
      </mesh>
    </group>
  );
}

