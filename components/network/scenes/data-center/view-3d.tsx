"use client";

// A cutaway data hall on a raised floor. Two rows of racks stand back to back
// around a contained hot aisle (smoked glass doors at each end and a glass
// roof); each row faces its own cold aisle, where perforated floor tiles let
// cold air up into the rack fronts. A black power busway and a yellow fiber
// tray run above each row. Outside: the power yard (utility feed, switchgear,
// a lineup of UPS battery cabinets, an enclosed generator on its fuel tank),
// the meet-me room where the providers' fiber comes in, a security entrance,
// your phone, and a second data center far away.
//
// The power yard, the cooling units and the meet-me room always wear their
// names (a phone has no hover); everything else answers on hover, and on tap,
// with a rim and its name. Tap a rack and its door swings open on the servers
// inside; during a failed drive the camera moves in and each server is numbered. Send a photo and its path lights up
// node by node: provider fiber, the core in the meet-me room, a rack, and the
// copy at the second site.
//
// The shift plays out here too: lines go dead and the UPS screens drain when
// the grid fails, the generator starts and smokes, a cooling unit's fans stop
// (and the spare's start), a hot row glows, and a rack with a failed drive
// shows an amber light on its top and on the server itself. Where the current
// incident is can glow (a hint).

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Edges, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { Pill3D, Stage3D, type SceneLabel, StageFloor } from "../stage-3d";
import { CableTube, Led, M, OFF, Packets, Phone, RackCabinet, RackUnit, glow } from "../kit";
import type { SceneBrand, ScenePalette } from "../theme";
import {
  PHOTO_RACK,
  PHOTO_STEP_MS,
  SPARE,
  minutes,
  parseRack,
  rackId,
  rowName,
  type GenState,
  type PhotoStage,
  type PowerState,
  type Row,
  type Unit,
} from "./model";
import { AMBER, hallTones, type HallTones } from "./tones";
import type { DataCenterViewProps } from "./index";
import { COPY } from "./copy";

type V3 = [number, number, number];
type Curve = THREE.Curve<THREE.Vector3>;

/* ----------------------------------------------------------------------------
 * Layout (1 unit is about 60 cm, one floor tile; racks are drawn at 0.72 of
 * the kit's size, which makes them one tile wide)
 * ------------------------------------------------------------------------- */

const S = 0.72;
const RACK_X = [-3.6, -2.52, -1.44, -0.36, 0.72];
const ROW_CX = -1.44;
const ROW_Z: Record<Row, number> = { a: -2.2, b: 0.3 };
const COLD_Z: Record<Row, number> = { a: -3.25, b: 1.45 };
const HOT_Z = -0.95;
const UNIT_POS: Record<Unit, V3> = { 1: [2.3, 0, -3.25], 2: [2.3, 0, 1.45] };
/** The spare cooling unit stands between the two, at the end of the hot aisle. */
const SPARE_POS: V3 = [2.3, 0, -0.95];
const HALL = { x0: -4.6, x1: 3.2, z0: -4.0, z1: 2.4 };
/** The hot aisle between the rack backs, and the height of the racks. */
const HOT = { x0: -4.12, x1: 1.24, z0: -1.82, z1: -0.08, top: 1.7 };
/** Overhead: the busway (power) and the fiber tray, offset either side of each row's center. */
const BUS_Y = 1.98;
const TRAY_Y = 2.3;
const BUS_Z: Record<Row, number> = { a: ROW_Z.a - 0.16, b: ROW_Z.b + 0.16 };
const TRAY_Z: Record<Row, number> = { a: ROW_Z.a + 0.16, b: ROW_Z.b - 0.16 };
const TRAY_X = -0.6;

const UTIL: V3 = [-9.0, 0, -2.6];
const SWG: V3 = [-6.8, 0, -2.6];
const UPS: V3 = [-6.9, 0, 0];
const GEN: V3 = [-8.8, 0, 1.9];
const SEC: V3 = [-5.2, 0, 1.85];
const MMR: V3 = [-0.6, 0, -4.9];
const PHONE: V3 = [5.0, 0, 2.6];
const BACKUP: V3 = [6.2, 0, -4.9];
const TARGET: V3 = [-0.36, 1.3, ROW_Z.b];

const vec = (p: V3 | number[]) => new THREE.Vector3(p[0], p[1], p[2]);
const pts = (list: V3[]) => list.map(vec);
const curve = (list: V3[]): Curve => new THREE.CatmullRomCurve3(pts(list), false, "centripetal");

/* Airflow */
const COLD_SUPPLY: Record<Unit, Curve> = {
  1: curve([[1.75, 0.16, COLD_Z.a], [-1.2, 0.16, COLD_Z.a], [-4.2, 0.16, COLD_Z.a]]),
  2: curve([[1.75, 0.16, COLD_Z.b], [-1.2, 0.16, COLD_Z.b], [-4.2, 0.16, COLD_Z.b]]),
};
const INTAKE: Record<Row, Curve[]> = {
  a: RACK_X.map((x) => curve([[x, 0.06, -3.45], [x, 0.7, -3.1], [x, 1.0, -2.66]])),
  b: RACK_X.map((x) => curve([[x, 0.06, 1.65], [x, 0.7, 1.2], [x, 1.0, 0.76]])),
};
const EXHAUST: Record<Row, Curve[]> = {
  a: RACK_X.map((x) => curve([[x, 1.0, -1.76], [x, 1.45, -1.2], [x, 2.3, HOT_Z]])),
  b: RACK_X.map((x) => curve([[x, 1.0, -0.14], [x, 1.45, -0.7], [x, 2.3, HOT_Z]])),
};
const RETURN_MAIN = curve([[-4.0, 2.55, HOT_Z], [-1.2, 2.6, HOT_Z], [1.6, 2.55, HOT_Z]]);
/** The spare pushes cold air under the floor to both cold aisles, and takes hot air back from overhead. */
const SPARE_SUPPLY: Curve[] = [
  curve([[1.8, 0.1, -0.95], [1.95, 0.1, -2.3], [1.6, 0.16, COLD_Z.a]]),
  curve([[1.8, 0.1, -0.95], [1.95, 0.1, 0.4], [1.6, 0.16, COLD_Z.b]]),
];
const SPARE_RETURN = curve([[1.6, 2.55, HOT_Z], [2.0, 2.5, HOT_Z], [2.3, 2.15, HOT_Z]]);
const RETURN_TO: Record<Unit, Curve> = {
  1: curve([[1.6, 2.55, HOT_Z], [2.3, 2.45, -2.0], [2.3, 2.15, COLD_Z.a]]),
  2: curve([[1.6, 2.55, HOT_Z], [2.3, 2.45, 0.4], [2.3, 2.15, COLD_Z.b]]),
};

/* Power */
const P_UTIL = pts([[-8.55, 0.06, -2.6], [-8.1, 0.06, -2.6], [-7.7, 0.06, -2.6]]);
const P_GEN = pts([[-8.8, 0.06, 1.3], [-8.7, 0.06, 0.2], [-8.4, 0.06, -1.4], [-7.5, 0.06, -2.28]]);
const P_SWG_UPS = pts([[-6.4, 0.06, -2.28], [-6.4, 0.06, -1.6], [-6.4, 0.06, -0.92]]);
const P_UPS_HALL = pts([[-5.85, 0.06, 0], [-5.2, 0.06, -0.5], [-4.8, 0.06, HOT_Z], [-4.75, 1.0, HOT_Z], [-4.55, BUS_Y, HOT_Z]]);
const P_FEED: Record<Row, THREE.Vector3[]> = {
  a: pts([[-4.55, BUS_Y, HOT_Z], [-4.45, BUS_Y, -1.6], [-4.3, BUS_Y, BUS_Z.a]]),
  b: pts([[-4.55, BUS_Y, HOT_Z], [-4.45, BUS_Y, -0.3], [-4.3, BUS_Y, BUS_Z.b]]),
};
const asCurve = (p: THREE.Vector3[]): Curve => new THREE.CatmullRomCurve3(p, false, "centripetal");
const C_UTIL = asCurve(P_UTIL);
const C_GEN = asCurve(P_GEN);
const C_SWG_UPS = asCurve(P_SWG_UPS);
const C_UPS_HALL = asCurve(P_UPS_HALL);
const C_FEED: Record<Row, Curve> = { a: asCurve(P_FEED.a), b: asCurve(P_FEED.b) };
const C_BUS: Record<Row, Curve> = {
  a: curve([[-4.3, BUS_Y - 0.08, BUS_Z.a], [ROW_CX, BUS_Y - 0.08, BUS_Z.a], [1.25, BUS_Y - 0.08, BUS_Z.a]]),
  b: curve([[-4.3, BUS_Y - 0.08, BUS_Z.b], [ROW_CX, BUS_Y - 0.08, BUS_Z.b], [1.25, BUS_Y - 0.08, BUS_Z.b]]),
};

/* Fiber */
const F_PROVIDERS = [-1.1, -0.6, -0.1].map((x) => pts([[x, 0.04, -8.6], [x, 0.04, -6.4], [x, 0.3, -5.62]]));
const F_TRUNK = pts([[TRAY_X, 1.0, -4.6], [TRAY_X, TRAY_Y - 0.02, -4.1], [TRAY_X, TRAY_Y - 0.02, -1.0], [TRAY_X, TRAY_Y - 0.02, 0.3]]);

/* The photo's trip: in through the provider fiber, up the tray to row B, out again to the far site */
const PHOTO_CURVES: Record<"up" | "store" | "copy", Curve> = {
  up: curve([[5.0, 1.3, 2.6], [5.8, 3.6, -1.0], [3.6, 3.4, -7.2], [0.2, 1.4, -8.8], [-0.6, 0.3, -7.6], [-0.6, 0.3, -6.2], [-0.6, 0.9, -4.95]]),
  store: curve([[-0.6, 0.9, -4.95], [-0.6, 1.8, -4.5], [TRAY_X, TRAY_Y, -3.6], [TRAY_X, TRAY_Y, -0.6], [-0.4, 2.1, 0.2], TARGET]),
  copy: curve([
    TARGET,
    [-0.4, 2.1, 0.2],
    [TRAY_X, TRAY_Y, -0.6],
    [TRAY_X, TRAY_Y, -3.6],
    [-0.6, 1.8, -4.5],
    [-0.6, 0.9, -4.95],
    [-0.1, 0.3, -6.0],
    [-0.1, 0.3, -7.6],
    [2.6, 2.2, -8.4],
    [5.0, 2.3, -6.6],
    [6.2, 1.2, -4.9],
  ]),
};

/* ----------------------------------------------------------------------------
 * Everything you can tap, with its hit box (the same boxes place the hover labels)
 * ------------------------------------------------------------------------- */

interface HitBox {
  id: string;
  size: V3;
  pos: V3;
}

const HITS: HitBox[] = [
  ...(["a", "b"] as Row[]).flatMap((r) =>
    RACK_X.map((x, i) => ({ id: rackId(r, i), size: [1.0, 1.75, 0.82] as V3, pos: [x, 0.88, ROW_Z[r]] as V3 }))
  ),
  { id: "cold-a", size: [5.8, 0.06, 1.1], pos: [ROW_CX + 0.1, 0.03, COLD_Z.a] },
  { id: "cold-b", size: [5.8, 0.06, 1.1], pos: [ROW_CX + 0.1, 0.03, COLD_Z.b] },
  { id: "hot", size: [HOT.x1 - HOT.x0, HOT.top, HOT.z1 - HOT.z0 - 0.04], pos: [(HOT.x0 + HOT.x1) / 2, HOT.top / 2, HOT_Z] },
  { id: "cooling-1", size: [1.1, 2.1, 1.3], pos: [UNIT_POS[1][0], 1.05, UNIT_POS[1][2]] },
  { id: "cooling-2", size: [1.1, 2.1, 1.3], pos: [UNIT_POS[2][0], 1.05, UNIT_POS[2][2]] },
  { id: `cooling-${SPARE}`, size: [1.1, 2.1, 1.3], pos: [SPARE_POS[0], 1.05, SPARE_POS[2]] },
  { id: "power", size: [5.9, 0.26, 0.3], pos: [-1.55, BUS_Y, BUS_Z.a] },
  { id: "power", size: [5.9, 0.26, 0.3], pos: [-1.55, BUS_Y, BUS_Z.b] },
  { id: "utility", size: [2.0, 3.2, 1.6], pos: [UTIL[0] - 0.4, 1.4, UTIL[2] - 0.3] },
  { id: "switchgear", size: [1.95, 1.45, 0.75], pos: [SWG[0], 0.72, SWG[2]] },
  { id: "ups", size: [2.25, 1.4, 1.85], pos: [UPS[0], 0.7, UPS[2]] },
  { id: "generator", size: [2.2, 1.9, 1.25], pos: [GEN[0], 0.95, GEN[2]] },
  { id: "mmr", size: [1.85, 1.5, 1.45], pos: [MMR[0], 0.75, MMR[2]] },
  { id: "security", size: [1.1, 2.3, 1.1], pos: [SEC[0], 1.15, SEC[2]] },
  { id: "phone", size: [0.8, 1.3, 0.6], pos: [PHONE[0], 0.65, PHONE[2]] },
  { id: "backup", size: [3.4, 1.3, 2.1], pos: [BACKUP[0], 0.65, BACKUP[2]] },
];

/** Short name for a hover label. */
function nameOf(id: string): string {
  const rack = parseRack(id);
  if (rack) return COPY.names.rack(rowName(rack.row), rack.index + 1);
  const N = COPY.names;
  switch (id) {
    case "cold-a":
    case "cold-b":
      return N.coldAisle;
    case "hot":
      return N.hotAisle;
    case "cooling-1":
      return N.cooling(1);
    case "cooling-2":
      return N.cooling(2);
    case `cooling-${SPARE}`:
      return N.spare;
    case "power":
      return N.power;
    case "utility":
      return N.utility;
    case "switchgear":
      return N.switchgear;
    case "ups":
      return N.ups;
    case "generator":
      return N.generator;
    case "mmr":
      return N.mmr;
    case "security":
      return N.security;
    case "phone":
      return N.phone;
    default:
      return N.backup;
  }
}

const PHOTO_ORDER: PhotoStage[] = ["idle", "up", "store", "copy", "done"];

function setCursor(on: boolean) {
  document.body.style.cursor = on ? "pointer" : "";
}

/* ----------------------------------------------------------------------------
 * Textures drawn in code
 * ------------------------------------------------------------------------- */

/** A small texture drawn on a canvas. Call inside useMemo; dispose with useDisposed. */
function canvasTexture(n: number, draw: (ctx: CanvasRenderingContext2D, n: number) => void, repeat?: [number, number]) {
  const canvas = document.createElement("canvas");
  canvas.width = n;
  canvas.height = n;
  const ctx = canvas.getContext("2d");
  if (ctx) draw(ctx, n);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  return t;
}

/** Disposes a texture or geometry when it's replaced or the view goes away. */
function useDisposed<T extends { dispose: () => void }>(thing: T): T {
  useEffect(() => () => thing.dispose(), [thing]);
  return thing;
}

/** Raised-floor tiles: a light panel with a dark seam and a bevel, one per unit. */
function useFloorTiles(palette: ScenePalette, w: number, d: number) {
  const { body, raised, bg } = palette;
  const tex = useMemo(
    () =>
      canvasTexture(
        128,
        (ctx, n) => {
          ctx.fillStyle = body;
          ctx.fillRect(0, 0, n, n);
          ctx.globalAlpha = 0.35;
          ctx.fillStyle = raised;
          ctx.fillRect(4, 4, n - 8, n - 8);
          ctx.globalAlpha = 1;
          ctx.strokeStyle = bg;
          ctx.lineWidth = 3;
          ctx.strokeRect(1.5, 1.5, n - 3, n - 3);
          ctx.strokeStyle = "rgba(255,255,255,0.08)";
          ctx.lineWidth = 1;
          ctx.strokeRect(4.5, 4.5, n - 9, n - 9);
        },
        [w, d]
      ),
    [body, raised, bg, w, d]
  );
  return useDisposed(tex);
}

/** A perforated tile: the same panel, with a field of holes. */
function usePerforatedTile(palette: ScenePalette) {
  const { body, bg } = palette;
  const tex = useMemo(
    () =>
      canvasTexture(128, (ctx, n) => {
        ctx.fillStyle = body;
        ctx.fillRect(0, 0, n, n);
        ctx.strokeStyle = bg;
        ctx.lineWidth = 3;
        ctx.strokeRect(1.5, 1.5, n - 3, n - 3);
        ctx.fillStyle = bg;
        for (let y = 0; y < 12; y++) {
          for (let x = 0; x < 12; x++) {
            ctx.beginPath();
            ctx.arc(12 + x * 9.5, 12 + y * 9.5, 3, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }),
    [body, bg]
  );
  return useDisposed(tex);
}

/** Holes in a rack door, as an alpha map: white is metal, black is open. */
function usePerforation() {
  const tex = useMemo(
    () =>
      canvasTexture(
        128,
        (ctx, n) => {
          ctx.fillStyle = "#FFFFFF";
          ctx.fillRect(0, 0, n, n);
          ctx.fillStyle = "#000000";
          for (let y = 0; y < 8; y++) {
            for (let x = 0; x < 8; x++) {
              ctx.beginPath();
              ctx.arc(8 + x * 16 + (y % 2) * 8, 8 + y * 16, 5.5, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        },
        [5, 8]
      ),
    []
  );
  return useDisposed(tex);
}

/** A soft vertical fade for air haze: solid at the bottom, gone at the top. */
function useRise() {
  const tex = useMemo(
    () =>
      canvasTexture(64, (ctx, n) => {
      const g = ctx.createLinearGradient(0, n, 0, 0);
      g.addColorStop(0, "#FFFFFF");
      g.addColorStop(0.35, "#9A9A9A");
      g.addColorStop(1, "#000000");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, n, n);
      // Fade the ends too, so a haze has no hard edges.
      const e = ctx.createLinearGradient(0, 0, n, 0);
      e.addColorStop(0, "rgba(0,0,0,1)");
      e.addColorStop(0.12, "rgba(0,0,0,0)");
      e.addColorStop(0.88, "rgba(0,0,0,0)");
      e.addColorStop(1, "rgba(0,0,0,1)");
      ctx.fillStyle = e;
      ctx.fillRect(0, 0, n, n);
      }),
    []
  );
  return useDisposed(tex);
}

/* ----------------------------------------------------------------------------
 * The scene
 * ------------------------------------------------------------------------- */

export default function DataCenter3D({
  palette,
  brand,
  reducedMotion,
  selected,
  photo,
  power,
  gridUp,
  generator,
  charge,
  batteryLeft,
  failedUnit,
  spareOn,
  temps,
  idleRow,
  downRow,
  fault,
  rebuilding,
  hints,
  onSelect,
}: DataCenterViewProps) {
  const accent = brand.primary;
  const tones = useMemo(() => hallTones(palette), [palette]);
  const sel = (id: string) => selected === id;
  const unitOn = (u: Unit) => failedUnit !== u;
  // A row gets cold air from its own unit, or from the spare once it runs.
  const rowCold = (u: Unit) => unitOn(u) || spareOn;
  const dark = power === "dark";
  const heatOf = (r: Row) => (temps ? Math.max(0, Math.min(1, (temps[r] - 72) / 18)) : 0);
  const perforation = usePerforation();
  const rise = useRise();
  const tile = usePerforatedTile(palette);

  // Hover: a rim and a name on whatever the pointer is over.
  const [hovered, setHovered] = useState<string | null>(null);
  useEffect(() => {
    if (!hovered) return;
    setCursor(true);
    return () => setCursor(false);
  }, [hovered]);
  useEffect(() => () => setCursor(false), []);
  const hover = (id: string) => (over: boolean) => setHovered((h) => (over ? id : h === id ? null : h));

  // The photo lights its path node by node and leaves it lit until it's done.
  const step = PHOTO_ORDER.indexOf(photo);
  const lit = {
    fiber: step === 1,
    mmr: step >= 1,
    tray: step >= 2 && step <= 3,
    rack: step >= 2,
    backup: step >= 3,
  };
  // A tapped rack opens; so does the one the photo is being saved on.
  const tapped = parseRack(selected) ? selected : null;
  const openRack = tapped ?? (photo === "store" ? PHOTO_RACK : null);

  const ST = COPY.diagramStatus;
  const top = (id: string, lift = 0.3): V3 => {
    const h = HITS.find((b) => b.id === id)!;
    return [h.pos[0], h.pos[1] + h.size[1] / 2 + lift, h.pos[2]];
  };
  const ring = (id: string) => (sel(id) ? accent : hovered === id ? palette.text : hints.includes(id) ? palette.signal : undefined);
  // A failed drive, rack open: number the servers so the stage's Server buttons match what's on screen.
  const pickServers = !!fault && !rebuilding && !!tapped;
  const openAt = parseRack(tapped);

  const labels: SceneLabel[] = [
    {
      id: "phone",
      position: [PHONE[0], 0.08, PHONE[2] + 0.6],
      content: (
        <Pill3D color={palette.text} border={ring("phone")}>
          {COPY.names.phone}
        </Pill3D>
      ),
    },
    // The power yard and the cooling units always wear their names and state, in words.
    {
      id: "utility",
      position: top("utility", 0.2),
      priority: power === "normal" ? 1 : 3,
      content: (
        <Pill3D color={gridUp ? palette.text : palette.danger} border={ring("utility") ?? (gridUp ? undefined : palette.danger)}>
          {COPY.names.utility}
          {gridUp ? "" : `: ${ST.out.toLowerCase()}`}
        </Pill3D>
      ),
    },
    {
      id: "switchgear",
      position: top("switchgear"),
      priority: power === "normal" ? 1 : 4,
      content: (
        <Pill3D color={palette.text} border={ring("switchgear")}>
          {COPY.names.switchgear}
        </Pill3D>
      ),
    },
    {
      id: "generator",
      position: top("generator"),
      priority: power === "normal" ? 1 : 4,
      content: (
        <Pill3D
          color={generator === "loaded" ? palette.ok : generator === "standby" ? palette.text : palette.signal}
          border={ring("generator")}
        >
          {COPY.names.generator}
          {generator === "standby"
            ? ""
            : `: ${(generator === "loaded" ? ST.loaded : generator === "running" ? ST.ready : ST.starting).toLowerCase()}`}
        </Pill3D>
      ),
    },
    ...([1, 2] as Unit[]).map((u) => ({
      id: `unit-${u}`,
      position: [UNIT_POS[u][0], 2.55, UNIT_POS[u][2]] as V3,
      priority: failedUnit ? 4 : 1,
      content: (
        <Pill3D color={unitOn(u) ? palette.text : palette.danger} border={ring(`cooling-${u}`) ?? (unitOn(u) ? undefined : palette.danger)}>
          {COPY.names.coolingShort(u)}
          {failedUnit ? `: ${(unitOn(u) ? ST.running : ST.stopped).toLowerCase()}` : ""}
        </Pill3D>
      ),
    })),
    {
      id: "unit-spare",
      position: [SPARE_POS[0], 2.55, SPARE_POS[2]] as V3,
      priority: failedUnit ? 4 : 1,
      content: (
        <Pill3D color={spareOn ? palette.ok : palette.text} border={ring(`cooling-${SPARE}`)}>
          {COPY.names.spareShort}
          {failedUnit ? `: ${(spareOn ? ST.running : ST.standby).toLowerCase()}` : ""}
        </Pill3D>
      ),
    },
    {
      id: "mmr",
      position: top("mmr"),
      priority: lit.mmr ? 3 : 0,
      content: (
        <Pill3D color={lit.mmr ? palette.signal : palette.text} border={ring("mmr")}>
          {COPY.names.mmr}
        </Pill3D>
      ),
    },
    ...(batteryLeft === null
      ? [
          {
            id: "ups",
            position: top("ups"),
            priority: 1,
            content: (
              <Pill3D color={dark ? palette.danger : palette.text} border={ring("ups")}>
                {COPY.names.ups}
                {dark ? `: ${ST.empty.toLowerCase()}` : ""}
              </Pill3D>
            ),
          },
        ]
      : []),
    ...(pickServers && openAt
      ? [0, 1, 2, 3].map((k) => ({
          id: `server-${k}`,
          position: [
            RACK_X[openAt.index] + 0.62,
            SERVER_Y[k] * S + 0.04,
            ROW_Z[openAt.row] + (openAt.row === "a" ? -0.5 : 0.5),
          ] as V3,
          priority: 8,
          content: <Pill3D color={palette.text}>{COPY.gear.server(k + 1)}</Pill3D>,
        }))
      : []),
    {
      id: "backup",
      position: [BACKUP[0], 1.75, BACKUP[2]],
      content: (
        <Pill3D color={lit.backup ? palette.signal : palette.text} border={hovered === "backup" ? palette.text : lit.backup ? palette.signal : undefined}>
          {COPY.names.backupFar}
        </Pill3D>
      ),
    },
    ...(temps
      ? (["a", "b"] as Row[]).map((r) => ({
          id: `temp-${r}`,
          position: [-4.75, 2.1, ROW_Z[r]] as V3,
          priority: 5,
          content: (
            <Pill3D color={temps[r] >= 80 ? palette.danger : palette.text} border={temps[r] >= 80 ? palette.danger : undefined}>
              {rowName(r)} {temps[r]}°F{temps[r] >= 80 ? ", too warm" : ""}
            </Pill3D>
          ),
        }))
      : []),
    ...(batteryLeft !== null
      ? [
          {
            id: "battery",
            position: [UPS[0], 1.75, UPS[2]] as V3,
            priority: 6,
            content: (
              <Pill3D color={batteryLeft < 60 ? palette.danger : palette.signal} border={batteryLeft < 60 ? palette.danger : palette.signal} size={14}>
                {COPY.names.battery(minutes(batteryLeft))}
              </Pill3D>
            ),
          },
        ]
      : []),
  ];
  // The hovered thing's name, and the tapped one's (a phone has no hover), unless it already wears a label.
  const named = new Set(["phone", "backup", "utility", "switchgear", "generator", "mmr", "cooling-1", "cooling-2", `cooling-${SPARE}`, ...(batteryLeft === null ? ["ups"] : [])]);
  const pinned = [selected, hovered].filter((id, i, all): id is string => !!id && !named.has(id) && all.indexOf(id) === i);
  pinned.forEach((id) => {
    const box = HITS.find((h) => h.id === id);
    if (!box) return;
    labels.push({
      id: `name-${id}`,
      position: [box.pos[0], box.pos[1] + box.size[1] / 2 + 0.3, box.pos[2]],
      priority: 7,
      content: (
        <Pill3D color={palette.text} border={sel(id) ? accent : palette.line}>
          {nameOf(id)}
        </Pill3D>
      ),
    });
  });
  // During a failed drive, an opened rack pulls the camera in close enough to read its servers.
  const rackFocus = pickServers && openAt ? { target: [RACK_X[openAt.index], 1.0, ROW_Z[openAt.row]] as V3, distance: 6.4 } : null;

  return (
    <Stage3D
      palette={palette}
      label={COPY.stage.label}
      camera={[-1.2, 11.5, 13.5]}
      target={[-1.4, 0.6, -1.8]}
      fov={38}
      minDistance={6}
      maxDistance={32}
      labels={labels}
      onMiss={() => onSelect(null)}
      shadow={{ y: 0, size: 30, opacity: 0.4 }}
      focus={rackFocus}
      // Air, packets and lights move on their own; with reduced motion nothing does, so draw on demand.
      animating={!reducedMotion}
    >
      {reducedMotion && <Redraw signature={JSON.stringify([selected, photo, power, gridUp, generator, charge, failedUnit, spareOn, temps, idleRow, downRow, fault, rebuilding, hints])} />}
      {/* Ground and the raised floor of the hall */}
      <group position={[-1.5, 0, -2.5]}>
        <StageFloor radius={20} color={palette.panel} y={-0.002} />
      </group>
      <Hall palette={palette} />

      {/* Cold aisles: perforated tiles in front of every rack, and cold air rising off them */}
      {(["a", "b"] as Row[]).map((r) => {
        const u: Unit = r === "a" ? 1 : 2;
        return (
          <group key={r}>
            <PerforatedTiles row={r} on={rowCold(u)} tex={tile} tones={tones} />
            <AirHaze
              position={[ROW_CX, 0.62, COLD_Z[r]]}
              size={[5.4, 1.2]}
              color={tones.cold}
              warm={tones.hot}
              heat={heatOf(r)}
              strength={rowCold(u) ? 0.16 : 0.04}
              rise={rise}
            />
          </group>
        );
      })}
      {/* Warm air rising out of the hot aisle */}
      <AirHaze position={[ROW_CX, 1.25, HOT_Z]} size={[5.2, 2.5]} color={tones.hot} warm={tones.hot} heat={0} strength={0.13} rise={rise} />

      {/* Racks */}
      {(["a", "b"] as Row[]).map((r) =>
        RACK_X.map((x, i) => {
          const id = rackId(r, i);
          return (
            <Rack
              key={id}
              row={r}
              x={x}
              palette={palette}
              brand={brand}
              reducedMotion={reducedMotion}
              heat={heatOf(r)}
              idle={idleRow === r || downRow === r || dark}
              open={openRack === id}
              fault={fault?.rack === id ? fault.server : null}
              rebuilding={rebuilding}
              writing={lit.rack && id === PHOTO_RACK}
              perforation={perforation}
            />
          );
        })
      )}
      <Containment palette={palette} />

      {/* Overhead: busway and fiber trays */}
      {(["a", "b"] as Row[]).map((r) => (
        <group key={r}>
          <Busway row={r} live={!dark} tones={tones} accent={accent} palette={palette} reducedMotion={reducedMotion} />
          <FiberTray from={[-4.2, TRAY_Y, TRAY_Z[r]]} to={[1.3, TRAY_Y, TRAY_Z[r]]} color={tones.fiber} lit={lit.tray && r === "b" ? palette.signal : null} />
        </group>
      ))}
      <FiberTray from={[TRAY_X, TRAY_Y, -4.3]} to={[TRAY_X, TRAY_Y, TRAY_Z.b + 0.08]} color={tones.fiber} lit={lit.tray ? palette.signal : null} />

      {/* Cooling and airflow */}
      {([1, 2] as Unit[]).map((u) => (
        <group key={u}>
          <CoolingUnit position={UNIT_POS[u]} state={unitOn(u) ? "running" : "failed"} palette={palette} tones={tones} reducedMotion={reducedMotion} />
          <Flow curves={[COLD_SUPPLY[u]]} per={8} color={tones.cold} on={unitOn(u)} reducedMotion={reducedMotion} />
          <Flow curves={INTAKE[u === 1 ? "a" : "b"]} per={2} color={tones.cold} on={rowCold(u)} reducedMotion={reducedMotion} speed={0.45} size={0.06} />
          <Flow curves={[RETURN_TO[u]]} per={3} color={tones.hot} on={unitOn(u)} reducedMotion={reducedMotion} />
        </group>
      ))}
      <CoolingUnit position={SPARE_POS} state={spareOn ? "running" : "standby"} palette={palette} tones={tones} reducedMotion={reducedMotion} />
      <Flow curves={SPARE_SUPPLY} per={5} color={tones.cold} on={spareOn} reducedMotion={reducedMotion} />
      <Flow curves={[SPARE_RETURN]} per={2} color={tones.hot} on={spareOn} reducedMotion={reducedMotion} />
      <Flow curves={[...EXHAUST.a, ...EXHAUST.b]} per={2} color={tones.hot} reducedMotion={reducedMotion} speed={0.4} size={0.06} />
      <Flow curves={[RETURN_MAIN]} per={8} color={tones.hot} reducedMotion={reducedMotion} />

      {/* Power yard */}
      <Utility live={gridUp} palette={palette} />
      <Switchgear power={power} gridUp={gridUp} palette={palette} />
      <UpsLineup power={power} charge={charge} palette={palette} reducedMotion={reducedMotion} />
      <Generator state={generator} palette={palette} reducedMotion={reducedMotion} />

      <PowerLine points={P_UTIL} curve={C_UTIL} state={gridUp ? "live" : "dead"} accent={accent} palette={palette} reducedMotion={reducedMotion} />
      <PowerLine points={P_GEN} curve={C_GEN} state={power === "generator" ? "live" : "idle"} accent={accent} palette={palette} reducedMotion={reducedMotion} />
      <PowerLine
        points={P_SWG_UPS}
        curve={C_SWG_UPS}
        state={power === "normal" || power === "generator" ? "live" : "idle"}
        accent={accent}
        palette={palette}
        reducedMotion={reducedMotion}
      />
      <PowerLine points={P_UPS_HALL} curve={C_UPS_HALL} state={dark ? "dead" : "live"} accent={accent} palette={palette} reducedMotion={reducedMotion} />
      {(["a", "b"] as Row[]).map((r) => (
        <PowerLine key={r} points={P_FEED[r]} curve={C_FEED[r]} state={dark ? "dead" : "live"} accent={accent} palette={palette} reducedMotion={reducedMotion} />
      ))}

      {/* Where the internet comes in */}
      <MeetMeRoom palette={palette} brand={brand} reducedMotion={reducedMotion} />
      {F_PROVIDERS.map((p, i) => (
        <CableTube key={i} points={p} color={tones.fiber} radius={0.04} glow={lit.fiber && i === 1 ? 1.1 : 0.25} />
      ))}
      <CableTube points={F_TRUNK} color={tones.fiber} radius={0.035} glow={lit.tray ? 0.9 : 0.2} />
      {lit.mmr && <Beacon size={[1.95, 1.2, 1.55]} position={[MMR[0], 0.6, MMR[2]]} color={palette.signal} />}

      <SecurityEntrance palette={palette} />

      {/* Your phone and the far-away backup */}
      <group position={[PHONE[0], 0, PHONE[2]]}>
        <mesh position={[0, 0.03, 0]}>
          <cylinderGeometry args={[0.32, 0.36, 0.06, 32]} />
          <meshStandardMaterial {...M.darkMetal} />
        </mesh>
        <group position={[0, 0.66, 0]} rotation={[-0.15, -0.3, 0]}>
          <Phone on color={photo === "up" ? palette.signal : brand.primary} scale={1.5} />
        </group>
      </group>
      <BackupSite palette={palette} brand={brand} reducedMotion={reducedMotion} lit={lit.backup} />
      {lit.backup && <Beacon size={[2.7, 0.95, 1.75]} position={[BACKUP[0] + 0.35, 0.47, BACKUP[2]]} color={palette.signal} />}

      <PhotoTrip stage={photo} palette={palette} brand={brand} reducedMotion={reducedMotion} />

      {/* Hit boxes last, so they sit over everything they stand for */}
      {HITS.map((h, i) => (
        <Hit
          key={`${h.id}-${i}`}
          id={h.id}
          size={h.size}
          position={h.pos}
          selected={sel(h.id)}
          hovered={hovered === h.id}
          hint={hints.includes(h.id) ? palette.signal : null}
          accent={accent}
          rim={palette.text}
          onSelect={onSelect}
          onHover={hover(h.id)}
        />
      ))}
    </Stage3D>
  );
}

/* ----------------------------------------------------------------------------
 * Pieces
 * ------------------------------------------------------------------------- */

function Hit({
  id,
  size,
  position,
  selected,
  hovered,
  hint,
  accent,
  rim,
  onSelect,
  onHover,
}: {
  id: string;
  size: V3;
  position: V3;
  selected: boolean;
  hovered: boolean;
  /** A rim in this color marks where the incident is (a hint). */
  hint: string | null;
  accent: string;
  rim: string;
  onSelect: (id: string | null) => void;
  onHover: (over: boolean) => void;
}) {
  // Selected keeps the accent rim; hover adds a quieter one; a hint glows.
  const color = selected ? accent : hovered ? rim : hint;
  return (
    <mesh
      position={position}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        if (e.delta > 6) return;
        e.stopPropagation();
        onSelect(id);
      }}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        onHover(true);
      }}
      onPointerOut={() => onHover(false)}
    >
      <boxGeometry args={size} />
      <meshBasicMaterial color={color ?? accent} transparent opacity={selected ? 0.08 : hovered || hint ? 0.05 : 0} depthWrite={false} />
      {color && <Edges color={color} />}
    </mesh>
  );
}

/**
 * With reduced motion the stage draws on demand: ask for a frame whenever the
 * floor's state changes, so lines, lights and doors (set in useFrame) catch up.
 */
function Redraw({ signature }: { signature: string }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    invalidate();
    // Doors and lights settle over a frame or two.
    const t = window.setTimeout(() => invalidate(), 60);
    return () => window.clearTimeout(t);
  }, [signature, invalidate]);
  return null;
}

/** A lit outline around a node the photo has passed through. */
function Beacon({ size, position, color }: { size: V3; position: V3; color: string }) {
  const c = useMemo(() => glow(color, 1.6), [color]);
  return (
    <mesh position={position} raycast={() => null}>
      <boxGeometry args={size} />
      <meshBasicMaterial color={color} transparent opacity={0.05} depthWrite={false} toneMapped={false} />
      <Edges color={c} />
    </mesh>
  );
}

function Hall({ palette }: { palette: ScenePalette }) {
  const w = HALL.x1 - HALL.x0;
  const d = HALL.z1 - HALL.z0;
  const cx = (HALL.x0 + HALL.x1) / 2;
  const cz = (HALL.z0 + HALL.z1) / 2;
  const tiles = useFloorTiles(palette, w, d);
  const wall = { color: palette.line, roughness: 0.7, metalness: 0.1 } as const;
  return (
    <group>
      {/* The raised floor: a slab on pedestals, its top laid with removable tiles */}
      <mesh position={[cx, -0.06, cz]}>
        <boxGeometry args={[w, 0.12, d]} />
        <meshStandardMaterial color={palette.raised} roughness={0.8} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[cx, 0.002, cz]}>
        <planeGeometry args={[w, d]} />
        <meshStandardMaterial map={tiles} roughness={0.62} metalness={0.05} />
      </mesh>
      {/* Walls, cut away low so the hall can be seen */}
      <mesh position={[cx, 0.2, HALL.z0]}>
        <boxGeometry args={[w, 0.4, 0.1]} />
        <meshStandardMaterial {...wall} />
      </mesh>
      <mesh position={[HALL.x1, 0.2, cz]}>
        <boxGeometry args={[0.1, 0.4, d]} />
        <meshStandardMaterial {...wall} />
      </mesh>
      <mesh position={[HALL.x0, 0.2, (HALL.z0 + 1.2) / 2]}>
        <boxGeometry args={[0.1, 0.4, 1.2 - HALL.z0]} />
        <meshStandardMaterial {...wall} />
      </mesh>
    </group>
  );
}

function PerforatedTiles({ row, on, tex, tones }: { row: Row; on: boolean; tex: THREE.Texture; tones: HallTones }) {
  return (
    <group>
      {RACK_X.map((x) => (
        <group key={x} position={[x, 0, COLD_Z[row]]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
            <planeGeometry args={[1.0, 1.0]} />
            <meshStandardMaterial map={tex} roughness={0.6} />
          </mesh>
          {/* Cold air showing through the holes */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]}>
            <planeGeometry args={[0.9, 0.9]} />
            <meshBasicMaterial color={tones.cold} transparent opacity={on ? 0.32 : 0.06} depthWrite={false} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** A soft curtain of colored air: cold rising off the tiles, or warm rising out of the hot aisle. */
function AirHaze({
  position,
  size,
  color,
  warm,
  heat,
  strength,
  rise,
}: {
  position: V3;
  size: [number, number];
  color: string;
  warm: string;
  heat: number;
  strength: number;
  rise: THREE.Texture;
}) {
  const tint = useMemo(() => new THREE.Color(color).lerp(new THREE.Color(warm), heat), [color, warm, heat]);
  return (
    <mesh position={position} raycast={() => null}>
      <planeGeometry args={size} />
      <meshBasicMaterial color={tint} alphaMap={rise} transparent opacity={strength} depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
  );
}

/* Racks ----------------------------------------------------------------- */

const RACK_W = 1.42;
const RACK_D = 1.05;
const RACK_H = 2.3;
const DOOR_OPEN = -1.85;
/** Server heights in a rack, from the top (server 1) down. */
const SERVER_Y = [1.79, 1.31, 0.83, 0.35];

function Rack({
  row,
  x,
  palette,
  brand,
  reducedMotion,
  heat,
  idle,
  open,
  fault,
  rebuilding,
  writing,
  perforation,
}: {
  row: Row;
  x: number;
  palette: ScenePalette;
  brand: SceneBrand;
  reducedMotion: boolean;
  heat: number;
  idle: boolean;
  open: boolean;
  /** The server (0 = top) with a failed drive, if any. */
  fault: number | null;
  rebuilding: boolean;
  writing: boolean;
  perforation: THREE.Texture;
}) {
  const faultColor = rebuilding ? palette.ok : AMBER;
  return (
    <group position={[x, 0, ROW_Z[row]]} rotation={[0, row === "a" ? Math.PI : 0, 0]} scale={S}>
      <RackCabinet accent={brand.primary} />
      {/* Top-of-rack switch, then four servers */}
      <TorSwitch live={!idle} palette={palette} reducedMotion={reducedMotion} />
      {[0.35, 0.83, 1.31, 1.79].map((y) => (
        <group key={y} position={[0, y, 0]}>
          <RackUnit kind="server" live={!idle} palette={palette} accent={brand.accent} reducedMotion={reducedMotion} />
        </group>
      ))}
      {writing && (
        // The server the photo is written to, ringed in the signal color.
        <mesh position={[0, 1.31, 0.47]} raycast={() => null}>
          <planeGeometry args={[1.3, 0.42]} />
          <meshBasicMaterial color={palette.signal} transparent opacity={0.12} depthWrite={false} toneMapped={false} />
          <Edges color={palette.signal} />
        </mesh>
      )}
      {/* Power strips down the back, one per feed */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.6, 1.15, -0.46]}>
          <boxGeometry args={[0.06, 1.9, 0.06]} />
          <meshStandardMaterial {...M.blackPlastic} />
        </mesh>
      ))}
      {fault !== null && (
        <>
          {/* The failed drive's light on the server's face (behind the door) and on its back */}
          <FaultLight position={[0.44, SERVER_Y[fault] + 0.04, 0.47]} size={[0.13, 0.07]} color={faultColor} blink={rebuilding} reducedMotion={reducedMotion} />
          <FaultLight position={[0.3, SERVER_Y[fault] + 0.04, -0.47]} size={[0.13, 0.07]} color={faultColor} blink={rebuilding} reducedMotion={reducedMotion} back />
          {/* The status light on top of the rack, seen from across the floor. It sits on the
              edge nearest the camera's side of the hall, clear of the busway and fiber tray overhead. */}
          <group position={[0, RACK_H + 0.07, row === "a" ? -0.42 : 0.42]}>
            <mesh>
              <cylinderGeometry args={[0.1, 0.12, 0.05, 20]} />
              <meshStandardMaterial {...M.blackPlastic} />
            </mesh>
            <FaultBeacon color={faultColor} blink={rebuilding} reducedMotion={reducedMotion} />
          </group>
        </>
      )}
      <RackDoor open={open} reducedMotion={reducedMotion} perforation={perforation} />
      {heat > 0 && (
        <mesh position={[0, 1.15, 0.6]} raycast={() => null}>
          <planeGeometry args={[RACK_W, RACK_H - 0.1]} />
          <meshBasicMaterial color={palette.danger} transparent opacity={heat * 0.45} depthWrite={false} toneMapped={false} />
        </mesh>
      )}
    </group>
  );
}

/** A bright status light on a server face: steady amber for a fault, blinking green while it rebuilds. */
function FaultLight({
  position,
  size,
  color,
  blink,
  reducedMotion,
  back = false,
}: {
  position: V3;
  size: [number, number];
  color: string;
  blink: boolean;
  reducedMotion: boolean;
  back?: boolean;
}) {
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  const c = useMemo(() => glow(color, 1.8), [color]);
  useFrame(({ clock }) => {
    if (!mat.current) return;
    mat.current.opacity = blink && !reducedMotion ? (Math.sin(clock.getElapsedTime() * 6) > -0.2 ? 1 : 0.25) : 1;
  });
  return (
    <mesh position={position} rotation={[0, back ? Math.PI : 0, 0]} raycast={() => null}>
      <planeGeometry args={size} />
      <meshBasicMaterial ref={mat} color={c} transparent toneMapped={false} />
    </mesh>
  );
}

/** The status beacon on top of a rack: a small lit dome that pulses so it can be spotted from across the floor. */
function FaultBeacon({ color, blink, reducedMotion }: { color: string; blink: boolean; reducedMotion: boolean }) {
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  const c = useMemo(() => glow(color, 2.0), [color]);
  useFrame(({ clock }) => {
    if (!mat.current) return;
    const t = clock.getElapsedTime();
    mat.current.opacity = reducedMotion ? 1 : blink ? (Math.sin(t * 6) > -0.2 ? 1 : 0.3) : 0.65 + 0.35 * Math.sin(t * 3.2);
  });
  return (
    <mesh position={[0, 0.1, 0]} raycast={() => null}>
      <sphereGeometry args={[0.1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
      <meshBasicMaterial ref={mat} color={c} transparent toneMapped={false} />
    </mesh>
  );
}

/**
 * The switch at the top of every rack, kept light (a port strip and two
 * lights) because there are ten of them.
 */
function TorSwitch({ live, palette, reducedMotion }: { live: boolean; palette: ScenePalette; reducedMotion: boolean }) {
  // Same depth as the kit's rack units: front face at z = 0.45.
  const front = 0.456;
  return (
    <group position={[0, 2.08, 0]}>
      <RoundedBox args={[1.2, 0.16, 0.9]} radius={0.012} smoothness={2}>
        <meshStandardMaterial {...M.rackSteel} />
      </RoundedBox>
      <mesh position={[0.08, 0, front - 0.004]}>
        <planeGeometry args={[0.86, 0.09]} />
        <meshStandardMaterial color="#060607" roughness={0.9} />
      </mesh>
      {/* Link lights along the top of the ports */}
      <mesh position={[0.08, 0.055, front - 0.003]}>
        <planeGeometry args={[0.8, 0.012]} />
        <meshBasicMaterial color={live ? glow(palette.ok, 1.3) : OFF} toneMapped={false} />
      </mesh>
      <Led position={[-0.48, 0.02, front - 0.002]} color={live ? palette.ok : palette.danger} reducedMotion={reducedMotion} size={0.04} />
      <Led position={[-0.48, -0.03, front - 0.002]} color={palette.ok} on={live} blink reducedMotion={reducedMotion} size={0.04} seed={0.3} />
    </group>
  );
}

/** A perforated front door on a hinge at the rack's left edge. Swings out when the rack is opened. */
function RackDoor({ open, reducedMotion, perforation }: { open: boolean; reducedMotion: boolean; perforation: THREE.Texture }) {
  const hinge = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    const g = hinge.current;
    if (!g) return;
    const goal = open ? DOOR_OPEN : 0;
    if (reducedMotion) g.rotation.y = goal;
    else g.rotation.y += (goal - g.rotation.y) * (1 - Math.exp(-dt * 7));
  });
  const w = RACK_W - 0.04;
  const h = RACK_H - 0.08;
  return (
    <group ref={hinge} position={[-RACK_W / 2, 0, RACK_D / 2 + 0.045]}>
      <group position={[w / 2, h / 2 + 0.06, 0]}>
        <mesh raycast={() => null}>
          <planeGeometry args={[w - 0.1, h - 0.1]} />
          <meshStandardMaterial color="#1C1E23" metalness={0.6} roughness={0.45} alphaMap={perforation} transparent depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
        {/* Frame */}
        {(
          [
            [0, h / 2 - 0.025, w, 0.05],
            [0, -h / 2 + 0.025, w, 0.05],
            [-w / 2 + 0.025, 0, 0.05, h],
            [w / 2 - 0.025, 0, 0.05, h],
          ] as const
        ).map(([fx, fy, fw, fh], i) => (
          <mesh key={i} position={[fx, fy, 0]} raycast={() => null}>
            <boxGeometry args={[fw, fh, 0.03]} />
            <meshStandardMaterial {...M.rackSteel} />
          </mesh>
        ))}
        {/* Handle on the free edge */}
        <mesh position={[w / 2 - 0.1, 0, 0.04]} raycast={() => null}>
          <boxGeometry args={[0.04, 0.36, 0.04]} />
          <meshStandardMaterial {...M.steel} />
        </mesh>
      </group>
    </group>
  );
}

/** Hot-aisle containment: smoked-glass doors at each end and a glass roof with return grilles. */
function Containment({ palette }: { palette: ScenePalette }) {
  const w = HOT.x1 - HOT.x0;
  const d = HOT.z1 - HOT.z0;
  const cx = (HOT.x0 + HOT.x1) / 2;
  const glass = (
    <meshPhysicalMaterial color="#0E1116" transparent opacity={0.38} roughness={0.12} metalness={0.2} depthWrite={false} side={THREE.DoubleSide} />
  );
  const frame = <meshStandardMaterial {...M.rackSteel} />;
  return (
    <group>
      {/* Roof */}
      <mesh position={[cx, HOT.top, HOT_Z]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
        <planeGeometry args={[w, d]} />
        {glass}
      </mesh>
      {RACK_X.map((x) => (
        <mesh key={x} position={[x, HOT.top + 0.004, HOT_Z]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
          <planeGeometry args={[0.5, 0.7]} />
          <meshStandardMaterial color={palette.bg} roughness={0.9} transparent opacity={0.7} />
        </mesh>
      ))}
      {[HOT.x0, ...RACK_X.map((x) => x + 0.54)].map((x) => (
        <mesh key={x} position={[x, HOT.top, HOT_Z]} raycast={() => null}>
          <boxGeometry args={[0.035, 0.035, d]} />
          {frame}
        </mesh>
      ))}
      {[HOT.z0, HOT.z1].map((z) => (
        <mesh key={z} position={[cx, HOT.top, z]} raycast={() => null}>
          <boxGeometry args={[w, 0.04, 0.04]} />
          {frame}
        </mesh>
      ))}
      {/* End doors: two sliding glass leaves in a frame */}
      {[HOT.x0 - 0.02, HOT.x1 + 0.02].map((x) => (
        <group key={x} position={[x, 0, HOT_Z]} rotation={[0, Math.PI / 2, 0]}>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[(s * d) / 2, HOT.top / 2, 0]} raycast={() => null}>
              <boxGeometry args={[0.05, HOT.top, 0.05]} />
              {frame}
            </mesh>
          ))}
          <mesh position={[0, HOT.top - 0.03, 0]} raycast={() => null}>
            <boxGeometry args={[d, 0.06, 0.06]} />
            {frame}
          </mesh>
          {[-1, 1].map((s) => (
            <group key={s} position={[(s * d) / 4, HOT.top / 2 - 0.02, s * 0.015]}>
              <mesh raycast={() => null}>
                <planeGeometry args={[d / 2 - 0.04, HOT.top - 0.1]} />
                {glass}
              </mesh>
              <mesh position={[-s * (d / 4 - 0.1), 0, 0.03]} raycast={() => null}>
                <boxGeometry args={[0.03, 0.4, 0.03]} />
                <meshStandardMaterial {...M.steel} />
              </mesh>
            </group>
          ))}
        </group>
      ))}
    </group>
  );
}

/* Overhead ----------------------------------------------------------------- */

/** A black busway duct above a row, with a tap-off box and drop cord to every rack. */
function Busway({
  row,
  live,
  tones,
  accent,
  palette,
  reducedMotion,
}: {
  row: Row;
  live: boolean;
  tones: HallTones;
  accent: string;
  palette: ScenePalette;
  reducedMotion: boolean;
}) {
  const z = BUS_Z[row];
  const x0 = -4.3;
  const x1 = 1.3;
  return (
    <group>
      <mesh position={[(x0 + x1) / 2, BUS_Y, z]}>
        <boxGeometry args={[x1 - x0, 0.12, 0.16]} />
        <meshStandardMaterial color={tones.busway} metalness={0.55} roughness={0.45} />
      </mesh>
      {/* Hangers to the ceiling */}
      {[x0 + 0.2, ROW_CX, x1 - 0.2].map((x) => (
        <mesh key={x} position={[x, BUS_Y + 0.45, z]}>
          <cylinderGeometry args={[0.012, 0.012, 0.8, 6]} />
          <meshStandardMaterial {...M.steel} />
        </mesh>
      ))}
      {RACK_X.map((x) => (
        <group key={x} position={[x + 0.2, BUS_Y - 0.13, z]}>
          <RoundedBox args={[0.2, 0.15, 0.15]} radius={0.015} smoothness={2}>
            <meshStandardMaterial color={tones.busway} metalness={0.4} roughness={0.5} />
          </RoundedBox>
          <Led position={[0, 0.02, row === "a" ? -0.078 : 0.078]} color={accent} on={live} size={0.05} />
          <mesh position={[0, -0.12, 0]}>
            <cylinderGeometry args={[0.014, 0.014, 0.12, 6]} />
            <meshStandardMaterial color={palette.bg} roughness={0.6} />
          </mesh>
        </group>
      ))}
      {live && !reducedMotion && <Packets curve={C_BUS[row]} color={accent} count={3} speed={0.3} size={0.05} />}
    </group>
  );
}

/** A yellow fiber tray: a shallow U-channel on hangers. Glows when the photo travels it. */
function FiberTray({ from, to, color, lit }: { from: V3; to: V3; color: string; lit: string | null }) {
  const a = vec(from);
  const b = vec(to);
  const len = a.distanceTo(b);
  const mid = a.clone().lerp(b, 0.5);
  const alongX = Math.abs(b.x - a.x) > Math.abs(b.z - a.z);
  const emissive = lit ?? "#000000";
  const mat = <meshStandardMaterial color={color} roughness={0.5} metalness={0.05} emissive={emissive} emissiveIntensity={lit ? 0.55 : 0} />;
  const W = 0.22;
  const hangers = Math.max(2, Math.round(len / 1.6));
  return (
    <group position={[mid.x, mid.y, mid.z]} rotation={[0, alongX ? 0 : Math.PI / 2, 0]}>
      <mesh position={[0, -0.04, 0]}>
        <boxGeometry args={[len, 0.015, W]} />
        {mat}
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0, 0, (s * W) / 2]}>
          <boxGeometry args={[len, 0.09, 0.015]} />
          {mat}
        </mesh>
      ))}
      {Array.from({ length: hangers }, (_, i) => (
        <mesh key={i} position={[-len / 2 + 0.2 + (i * (len - 0.4)) / (hangers - 1), 0.4, 0]}>
          <cylinderGeometry args={[0.01, 0.01, 0.8, 6]} />
          <meshStandardMaterial {...M.steel} />
        </mesh>
      ))}
    </group>
  );
}

/** Arrows riding along curves, for air. Still (but shown) when motion is reduced. */
function Flow({
  curves,
  per,
  color,
  on = true,
  reducedMotion,
  speed = 0.3,
  size = 0.08,
}: {
  curves: Curve[];
  per: number;
  color: string;
  on?: boolean;
  reducedMotion: boolean;
  speed?: number;
  size?: number;
}) {
  const count = curves.length * per;
  const mesh = useRef<THREE.InstancedMesh>(null);
  const tmp = useMemo(() => new THREE.Object3D(), []);
  const up = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const tangent = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ clock }) => {
    const m = mesh.current;
    if (!m) return;
    const t = reducedMotion ? 0.25 : clock.getElapsedTime() * speed;
    let k = 0;
    for (let c = 0; c < curves.length; c++) {
      for (let i = 0; i < per; i++, k++) {
        const u = (i / per + t + c * 0.137) % 1;
        if (!on) {
          tmp.scale.setScalar(0);
        } else {
          curves[c].getPointAt(u, tmp.position);
          curves[c].getTangentAt(u, tangent);
          tmp.quaternion.setFromUnitVectors(up, tangent);
          tmp.scale.setScalar(0.45 + Math.sin(Math.PI * u) * 0.55);
        }
        tmp.updateMatrix();
        m.setMatrixAt(k, tmp.matrix);
      }
    }
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]} raycast={() => null}>
      <coneGeometry args={[size, size * 2.4, 10]} />
      <meshBasicMaterial color={color} toneMapped={false} transparent opacity={0.85} />
    </instancedMesh>
  );
}

/** A row of louver slats, instanced. Laid along x, stacked in y, on a face pointing +z. */
function Louvers({
  count,
  width,
  pitch,
  position,
  rotation,
  color = "#3E4540",
}: {
  count: number;
  width: number;
  pitch: number;
  position: V3;
  rotation?: V3;
  color?: string;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const o = new THREE.Object3D();
    o.rotation.x = -0.6;
    for (let i = 0; i < count; i++) {
      o.position.set(0, (i - (count - 1) / 2) * pitch, 0);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  }, [count, pitch]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} position={position} rotation={rotation}>
      <boxGeometry args={[width, pitch * 0.7, 0.012]} />
      <meshStandardMaterial color={color} metalness={0.4} roughness={0.55} />
    </instancedMesh>
  );
}

/** A computer-room air handler: front grille, status panel, and two fans in the top intake. A spare stands by with its fans still. */
function CoolingUnit({
  position,
  state,
  palette,
  tones,
  reducedMotion,
}: {
  position: V3;
  state: "running" | "failed" | "standby";
  palette: ScenePalette;
  tones: HallTones;
  reducedMotion: boolean;
}) {
  const failed = state === "failed";
  const standby = state === "standby";
  const fans = useRef<(THREE.Group | null)[]>([]);
  useFrame((_, dt) => {
    if (state !== "running" || reducedMotion) return;
    fans.current.forEach((f, i) => {
      if (f) f.rotation.y += dt * (6 + i * 0.6);
    });
  });
  const danger = palette.danger;
  const cold = tones.cold;
  const muted = palette.muted;
  const screenTex = useMemo(
    () =>
      canvasTexture(128, (ctx, n) => {
      ctx.fillStyle = "#06080B";
      ctx.fillRect(0, 0, n, n);
      if (failed) {
        ctx.fillStyle = danger;
        ctx.beginPath();
        ctx.moveTo(n / 2, n * 0.18);
        ctx.lineTo(n * 0.84, n * 0.8);
        ctx.lineTo(n * 0.16, n * 0.8);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#06080B";
        ctx.fillRect(n / 2 - 5, n * 0.38, 10, n * 0.24);
        ctx.fillRect(n / 2 - 5, n * 0.67, 10, 9);
      } else if (standby) {
        ctx.fillStyle = muted;
        ctx.font = `700 ${Math.round(n * 0.24)}px system-ui, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("STBY", n / 2, n / 2);
      } else {
        ctx.fillStyle = cold;
        ctx.font = `700 ${Math.round(n * 0.32)}px system-ui, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("64°", n / 2, n * 0.42);
        // A little bar graph of fan speed.
        for (let i = 0; i < 6; i++) {
          ctx.globalAlpha = i < 4 ? 1 : 0.25;
          ctx.fillRect(n * 0.18 + i * n * 0.11, n * 0.68, n * 0.08, n * 0.14);
        }
        ctx.globalAlpha = 1;
      }
      }),
    [failed, standby, danger, cold, muted]
  );
  const screen = useDisposed(screenTex);
  const body = "#D3D6DA";
  return (
    <group position={position}>
      <RoundedBox args={[1.0, 2.0, 1.2]} radius={0.03} smoothness={2} position={[0, 1.0, 0]}>
        <meshStandardMaterial color={body} metalness={0.3} roughness={0.5} />
      </RoundedBox>
      {/* The front faces the racks (-x): two doors, a louvered grille below, the status panel above */}
      <group position={[-0.502, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh position={[0, 0.62, -0.001]}>
          <planeGeometry args={[1.04, 0.9]} />
          <meshStandardMaterial color="#202326" roughness={0.8} />
        </mesh>
        <Louvers count={11} width={1.0} pitch={0.075} position={[0, 0.62, 0.01]} color="#8E9399" />
        <mesh position={[0, 1.15, 0.001]}>
          <planeGeometry args={[1.14, 0.012]} />
          <meshBasicMaterial color="#7D8288" />
        </mesh>
        <mesh position={[0, 1.6, 0.002]}>
          <planeGeometry args={[0.012, 0.8]} />
          <meshBasicMaterial color="#7D8288" />
        </mesh>
        <mesh position={[-0.25, 1.62, 0.003]}>
          <planeGeometry args={[0.3, 0.3]} />
          <meshBasicMaterial map={screen} toneMapped={false} color={glow("#FFFFFF", 1.25)} />
        </mesh>
        <Led position={[-0.25, 1.4, 0.004]} color={failed ? palette.danger : palette.ok} on={!standby} size={0.06} />
        <mesh position={[0.32, 1.45, 0.02]}>
          <boxGeometry args={[0.03, 0.22, 0.03]} />
          <meshStandardMaterial {...M.darkMetal} />
        </mesh>
      </group>
      {/* Top intake: two fans behind guards */}
      {[-0.27, 0.27].map((z, i) => (
        <group key={z} position={[0, 2.005, z]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.24, 32]} />
            <meshStandardMaterial color="#121315" roughness={0.7} />
          </mesh>
          <group ref={(el) => void (fans.current[i] = el)} position={[0, 0.012, 0]}>
            <mesh>
              <cylinderGeometry args={[0.06, 0.06, 0.02, 16]} />
              <meshStandardMaterial {...M.darkMetal} />
            </mesh>
            {Array.from({ length: 7 }, (_, k) => (
              <mesh key={k} rotation={[0.35, (k / 7) * Math.PI * 2, 0]} position={[0, 0, 0]}>
                <boxGeometry args={[0.07, 0.008, 0.42]} />
                <meshStandardMaterial color={failed ? "#4A4D52" : "#2E3136"} metalness={0.5} roughness={0.45} />
              </mesh>
            ))}
          </group>
          {/* Guard: a ring and four spokes */}
          <mesh position={[0, 0.03, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.235, 0.01, 6, 32]} />
            <meshStandardMaterial {...M.steel} />
          </mesh>
          {[0, Math.PI / 2].map((a) => (
            <mesh key={a} position={[0, 0.03, 0]} rotation={[0, a, 0]}>
              <boxGeometry args={[0.47, 0.008, 0.012]} />
              <meshStandardMaterial {...M.steel} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function PowerLine({
  points,
  curve: c,
  state,
  accent,
  palette,
  reducedMotion,
  radius = 0.045,
}: {
  points: THREE.Vector3[];
  curve: Curve;
  state: "live" | "idle" | "dead";
  accent: string;
  palette: ScenePalette;
  reducedMotion: boolean;
  radius?: number;
}) {
  const color = state === "live" ? accent : state === "dead" ? palette.danger : palette.line;
  return (
    <group>
      <CableTube points={points} color={color} radius={radius} cut={state === "dead"} glow={state === "live" ? 0.35 : 0} />
      {state === "live" && !reducedMotion && <Packets curve={c} color={accent} count={3} speed={0.35} size={0.06} />}
    </group>
  );
}

function Utility({ live, palette }: { live: boolean; palette: ScenePalette }) {
  const wires = useMemo(
    () =>
      [-0.12, 0.12].map(
        (dz) =>
          new THREE.TubeGeometry(
            new THREE.CatmullRomCurve3([vec([-0.9, 2.9, -0.6 + dz]), vec([-0.5, 2.0, -0.3 + dz]), vec([-0.15, 0.82, dz])]),
            24,
            0.015,
            6,
            false
          )
      ),
    []
  );
  useEffect(() => () => wires.forEach((g) => g.dispose()), [wires]);
  return (
    <group position={UTIL}>
      {/* Pad-mounted transformer */}
      <RoundedBox args={[0.9, 0.8, 0.8]} radius={0.04} smoothness={2} position={[0, 0.4, 0]}>
        <meshStandardMaterial color="#4B5A4E" metalness={0.5} roughness={0.55} />
      </RoundedBox>
      {Array.from({ length: 5 }, (_, i) => (
        <mesh key={i} position={[0.1 + i * 0.07, 0.4, 0.42]}>
          <boxGeometry args={[0.03, 0.6, 0.06]} />
          <meshStandardMaterial color="#3E4B41" metalness={0.5} roughness={0.55} />
        </mesh>
      ))}
      <Led position={[-0.3, 0.68, 0.402]} color={live ? palette.ok : palette.danger} size={0.06} />
      {/* Utility pole */}
      <mesh position={[-0.9, 1.5, -0.6]}>
        <cylinderGeometry args={[0.06, 0.08, 3.0, 12]} />
        <meshStandardMaterial color="#5A4636" roughness={0.9} />
      </mesh>
      <mesh position={[-0.9, 2.85, -0.6]}>
        <boxGeometry args={[0.08, 0.06, 0.7]} />
        <meshStandardMaterial color="#5A4636" roughness={0.9} />
      </mesh>
      {wires.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshStandardMaterial color={live ? "#1A1B1E" : OFF} roughness={0.6} />
        </mesh>
      ))}
    </group>
  );
}

/** Four sections: the utility breaker, two to the UPS and the hall, and the generator breaker. */
function Switchgear({ power, gridUp, palette }: { power: PowerState; gridUp: boolean; palette: ScenePalette }) {
  const utilityLed = power === "normal" ? palette.ok : gridUp ? palette.signal : palette.danger;
  const feedLed = power === "normal" || power === "generator" ? palette.ok : power === "dark" ? palette.danger : OFF;
  const genLed = power === "generator" ? palette.ok : OFF;
  return (
    <group position={SWG}>
      {[-0.69, -0.23, 0.23, 0.69].map((x, i) => (
        <group key={x} position={[x, 0, 0]}>
          <RoundedBox args={[0.44, 1.3, 0.6]} radius={0.02} smoothness={2} position={[0, 0.65, 0]}>
            <meshStandardMaterial color="#B8BCC2" metalness={0.5} roughness={0.45} />
          </RoundedBox>
          <mesh position={[0.14, 0.7, 0.302]}>
            <boxGeometry args={[0.03, 0.18, 0.02]} />
            <meshStandardMaterial {...M.darkMetal} />
          </mesh>
          <mesh position={[-0.05, 1.05, 0.301]}>
            <planeGeometry args={[0.2, 0.12]} />
            <meshBasicMaterial color="#10141A" />
          </mesh>
          <Led
            position={[-0.05, 1.05, 0.303]}
            size={0.05}
            color={i === 0 ? utilityLed : i === 3 ? genLed : feedLed}
          />
        </group>
      ))}
    </group>
  );
}

/** The UPS room: one UPS module and four battery cabinets in a lineup, each with a status display that drains on battery. */
function UpsLineup({ power, charge, palette, reducedMotion }: { power: PowerState; charge: number; palette: ScenePalette; reducedMotion: boolean }) {
  const onBattery = power === "ups";
  const level = Math.max(0.02, Math.min(1, charge));
  const shown = power === "dark" || (onBattery && level < 0.2) ? palette.danger : onBattery ? palette.signal : palette.ok;
  const xs = [-0.84, -0.42, 0, 0.42, 0.84];
  return (
    <group position={UPS}>
      <mesh position={[0, 0.015, 0]}>
        <boxGeometry args={[2.2, 0.03, 1.8]} />
        <meshStandardMaterial color={palette.raised} roughness={0.8} />
      </mesh>
      {/* Low walls */}
      {(
        [
          [0, -0.9, 2.2, 0.06],
          [0, 0.9, 2.2, 0.06],
        ] as const
      ).map(([x, z, w, d]) => (
        <mesh key={z} position={[x, 0.15, z]}>
          <boxGeometry args={[w, 0.3, d]} />
          <meshStandardMaterial color={palette.line} roughness={0.7} />
        </mesh>
      ))}
      <mesh position={[-1.1, 0.15, 0]}>
        <boxGeometry args={[0.06, 0.3, 1.8]} />
        <meshStandardMaterial color={palette.line} roughness={0.7} />
      </mesh>
      {xs.map((x, i) => {
        const ups = i === 0;
        return (
          <group key={x} position={[x, 0, 0.1]}>
            <RoundedBox args={[0.4, 1.25, 0.55]} radius={0.015} smoothness={2} position={[0, 0.655, 0]}>
              {ups ? <meshStandardMaterial color="#C3C6CB" metalness={0.4} roughness={0.5} /> : <meshStandardMaterial {...M.blackPlastic} />}
            </RoundedBox>
            {/* Door seam and vents */}
            <mesh position={[0, 0.66, 0.277]}>
              <planeGeometry args={[0.36, 1.18]} />
              <meshStandardMaterial color={ups ? "#B5B9BF" : "#232428"} roughness={0.6} />
            </mesh>
            <Louvers count={6} width={0.3} pitch={0.05} position={[0, 0.3, 0.285]} color={ups ? "#8E9399" : "#2E3034"} />
            {/* Status display: a lit panel and a charge bar */}
            <mesh position={[0, 1.08, 0.279]}>
              <planeGeometry args={[0.26, 0.16]} />
              <meshBasicMaterial color="#06080B" />
            </mesh>
            <mesh position={[-0.11 + 0.11 * level, 1.05, 0.281]} scale={[level, 1, 1]}>
              <planeGeometry args={[0.22, 0.035]} />
              <meshBasicMaterial color={glow(shown, 1.4)} toneMapped={false} />
            </mesh>
            <Led position={[-0.09, 1.12, 0.281]} color={shown} blink={onBattery} reducedMotion={reducedMotion} seed={i / 5} size={0.03} />
            <Led position={[-0.04, 1.12, 0.281]} color={ups ? palette.ok : shown} reducedMotion={reducedMotion} size={0.03} />
          </group>
        );
      })}
    </group>
  );
}

/** A standby generator: an enclosed unit on its fuel-tank skid, with vents and an exhaust stack. */
function Generator({ state, palette, reducedMotion }: { state: GenState; palette: ScenePalette; reducedMotion: boolean }) {
  const running = state === "running" || state === "loaded";
  const starting = state === "starting";
  const shell = { color: "#8A9488", metalness: 0.45, roughness: 0.5 } as const;
  return (
    <group position={GEN}>
      {/* Fuel tank skid with rails, fill cap and level gauge */}
      <RoundedBox args={[2.1, 0.3, 1.12]} radius={0.03} smoothness={2} position={[0, 0.15, 0]}>
        <meshStandardMaterial {...M.darkMetal} />
      </RoundedBox>
      {[-0.55, 0.55].map((z) => (
        <mesh key={z} position={[0, 0.03, z]}>
          <boxGeometry args={[2.16, 0.06, 0.08]} />
          <meshStandardMaterial {...M.rackSteel} />
        </mesh>
      ))}
      <mesh position={[0.85, 0.33, 0.42]}>
        <cylinderGeometry args={[0.05, 0.05, 0.06, 14]} />
        <meshStandardMaterial {...M.steel} />
      </mesh>
      <mesh position={[0.6, 0.15, 0.562]}>
        <circleGeometry args={[0.05, 20]} />
        <meshStandardMaterial color="#E9E8E4" roughness={0.4} />
      </mesh>
      {/* Enclosure */}
      <RoundedBox args={[1.95, 1.1, 0.98]} radius={0.04} smoothness={2} position={[0, 0.86, 0]}>
        <meshStandardMaterial {...shell} />
      </RoundedBox>
      {/* Doors on the long side, with intake louvers and handles */}
      {[-0.48, 0.48].map((x) => (
        <group key={x} position={[x, 0.86, 0.492]}>
          <mesh>
            <planeGeometry args={[0.9, 1.0]} />
            <meshStandardMaterial {...shell} roughness={0.55} />
          </mesh>
          <Louvers count={7} width={0.6} pitch={0.065} position={[0, 0.05, 0.008]} color="#5E665D" />
          <mesh position={[x < 0 ? 0.38 : -0.38, -0.25, 0.02]}>
            <boxGeometry args={[0.03, 0.14, 0.03]} />
            <meshStandardMaterial {...M.steel} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.86, 0.494]}>
        <planeGeometry args={[0.012, 1.0]} />
        <meshBasicMaterial color="#5E665D" />
      </mesh>
      {/* Radiator end */}
      <Louvers count={12} width={0.8} pitch={0.07} position={[0.978, 0.86, 0]} rotation={[0, Math.PI / 2, 0]} color="#3E4540" />
      {/* Muffler on the roof and the exhaust stack with its rain cap */}
      <mesh position={[-0.35, 1.52, -0.15]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.11, 0.11, 0.7, 18]} />
        <meshStandardMaterial {...M.darkMetal} />
      </mesh>
      <mesh position={[-0.55, 1.78, -0.15]}>
        <cylinderGeometry args={[0.06, 0.06, 0.45, 14]} />
        <meshStandardMaterial {...M.darkMetal} />
      </mesh>
      <mesh position={[-0.55, 2.02, -0.15]} rotation={[0, 0, running ? -0.9 : 0]}>
        <cylinderGeometry args={[0.075, 0.075, 0.012, 16]} />
        <meshStandardMaterial {...M.darkMetal} />
      </mesh>
      {/* Control panel */}
      <mesh position={[-0.7, 1.05, 0.5]}>
        <planeGeometry args={[0.24, 0.18]} />
        <meshBasicMaterial color="#10141A" />
      </mesh>
      <Led position={[-0.7, 1.05, 0.503]} color={running ? palette.ok : starting ? palette.signal : OFF} size={0.07} blink={starting} reducedMotion={reducedMotion} />
      <Exhaust on={running || starting} reducedMotion={reducedMotion} />
    </group>
  );
}

function Exhaust({ on, reducedMotion }: { on: boolean; reducedMotion: boolean }) {
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  useFrame(({ clock }) => {
    refs.current.forEach((m, i) => {
      if (!m) return;
      m.visible = on && !reducedMotion;
      if (!m.visible) return;
      const u = (clock.getElapsedTime() * 0.45 + i / 5) % 1;
      m.position.set(-0.55 + Math.sin(i * 1.7) * 0.06 + u * 0.15, 2.05 + u * 1.1, -0.15);
      m.scale.setScalar(0.1 + u * 0.28);
      (m.material as THREE.MeshBasicMaterial).opacity = 0.45 * (1 - u);
    });
  });
  return (
    <>
      {Array.from({ length: 5 }, (_, i) => (
        <mesh key={i} ref={(el) => void (refs.current[i] = el)} visible={false} raycast={() => null}>
          <sphereGeometry args={[1, 12, 10]} />
          <meshBasicMaterial color="#9AA0A6" transparent opacity={0.4} depthWrite={false} />
        </mesh>
      ))}
    </>
  );
}

function MeetMeRoom({ palette, brand, reducedMotion }: { palette: ScenePalette; brand: SceneBrand; reducedMotion: boolean }) {
  return (
    <group position={MMR}>
      <mesh position={[0, 0.015, 0]}>
        <boxGeometry args={[1.8, 0.03, 1.4]} />
        <meshStandardMaterial color={palette.raised} roughness={0.8} />
      </mesh>
      {(
        [
          [0, -0.7, 1.8, 0.06],
          [-0.9, 0, 0.06, 1.4],
          [0.9, 0, 0.06, 1.4],
        ] as const
      ).map(([x, z, w, d]) => (
        <mesh key={`${x}${z}`} position={[x, 0.2, z]}>
          <boxGeometry args={[w, 0.4, d]} />
          <meshStandardMaterial color={palette.line} roughness={0.7} />
        </mesh>
      ))}
      {[-0.45, 0.45].map((x, i) => (
        <group key={x} position={[x, 0.03, -0.05]} scale={0.55}>
          <RackCabinet height={2.2} accent={brand.accent} />
          <group position={[0, 1.2, 0]}>
            <RackUnit kind="patch" live palette={palette} accent={brand.accent} reducedMotion={reducedMotion} />
          </group>
          <group position={[0, 0.85, 0]}>
            <RackUnit kind={i === 0 ? "router" : "core"} live palette={palette} accent={brand.accent} reducedMotion={reducedMotion} />
          </group>
          <group position={[0, 1.55, 0]}>
            <RackUnit kind="patch" live palette={palette} accent={brand.accent} reducedMotion={reducedMotion} />
          </group>
        </group>
      ))}
    </group>
  );
}

function SecurityEntrance({ palette }: { palette: ScenePalette }) {
  return (
    <group position={SEC}>
      <mesh position={[0, 0.015, 0]}>
        <boxGeometry args={[1.0, 0.03, 1.0]} />
        <meshStandardMaterial {...M.darkMetal} />
      </mesh>
      {/* Glass vestibule with two doors */}
      <mesh position={[0, 1.0, 0]}>
        <boxGeometry args={[0.96, 1.96, 0.96]} />
        <meshPhysicalMaterial color="#9FC6E6" transparent opacity={0.16} roughness={0.1} metalness={0.1} depthWrite={false} />
        <Edges color="#C9CDD2" />
      </mesh>
      {[
        [0, 0.49, 0],
        [0.49, 0, Math.PI / 2],
      ].map(([x, z, r]) => (
        <mesh key={`${x}${z}`} position={[x, 0.95, z]} rotation={[0, r, 0]}>
          <boxGeometry args={[0.6, 1.85, 0.03]} />
          <meshStandardMaterial {...M.steel} transparent opacity={0.55} />
        </mesh>
      ))}
      {/* Badge reader */}
      <mesh position={[-0.3, 0.55, 0.6]}>
        <boxGeometry args={[0.05, 1.1, 0.05]} />
        <meshStandardMaterial {...M.darkMetal} />
      </mesh>
      <mesh position={[-0.3, 1.12, 0.6]}>
        <boxGeometry args={[0.12, 0.16, 0.05]} />
        <meshStandardMaterial {...M.blackPlastic} />
      </mesh>
      <Led position={[-0.3, 1.16, 0.626]} color={palette.ok} size={0.04} />
      {/* Camera on top */}
      <mesh position={[0.4, 2.02, 0.4]}>
        <sphereGeometry args={[0.1, 16, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
        <meshPhysicalMaterial color="#10141C" roughness={0.05} clearcoat={1} />
      </mesh>
    </group>
  );
}

/**
 * The second data center, far away: a low building with a loading dock, small
 * condensers on the roof, and a fenced yard with its own generator.
 */
function BackupSite({
  palette,
  brand,
  reducedMotion,
  lit,
}: {
  palette: ScenePalette;
  brand: SceneBrand;
  reducedMotion: boolean;
  lit: boolean;
}) {
  const concrete = { color: "#5E636B", metalness: 0.15, roughness: 0.8 } as const;
  const bx = 0.35;
  return (
    <group position={BACKUP}>
      {/* The building and its parapet */}
      <RoundedBox args={[2.4, 0.78, 1.5]} radius={0.02} smoothness={2} position={[bx, 0.39, 0]}>
        <meshStandardMaterial {...concrete} />
      </RoundedBox>
      <mesh position={[bx, 0.8, 0]}>
        <boxGeometry args={[2.44, 0.05, 1.54]} />
        <meshStandardMaterial color="#4C5057" roughness={0.8} />
      </mesh>
      {/* A band of windows with racks glowing behind */}
      <mesh position={[bx - 0.45, 0.5, 0.752]}>
        <planeGeometry args={[1.3, 0.22]} />
        <meshStandardMaterial color="#0E1116" roughness={0.2} metalness={0.3} />
      </mesh>
      {Array.from({ length: 7 }, (_, i) => (
        <Led
          key={i}
          position={[bx - 1.0 + i * 0.18, 0.5, 0.756]}
          color={lit ? palette.signal : i % 3 === 2 ? brand.accent : palette.ok}
          blink
          reducedMotion={reducedMotion}
          seed={i / 7}
          size={0.045}
        />
      ))}
      {/* Loading dock: a raised apron, a roll-up door and two bumpers */}
      <mesh position={[bx + 0.75, 0.11, 0.98]}>
        <boxGeometry args={[0.7, 0.22, 0.46]} />
        <meshStandardMaterial {...concrete} roughness={0.9} />
      </mesh>
      <mesh position={[bx + 0.75, 0.47, 0.752]}>
        <planeGeometry args={[0.52, 0.46]} />
        <meshStandardMaterial color="#9AA0A6" metalness={0.5} roughness={0.5} />
      </mesh>
      <Louvers count={8} width={0.5} pitch={0.055} position={[bx + 0.75, 0.47, 0.756]} color="#7E848B" />
      {[-0.3, 0.3].map((dx) => (
        <mesh key={dx} position={[bx + 0.75 + dx, 0.17, 1.215]}>
          <boxGeometry args={[0.07, 0.1, 0.04]} />
          <meshStandardMaterial {...M.blackPlastic} />
        </mesh>
      ))}
      {/* Rooftop condensers, each with a fan on top */}
      {[-0.4, 0.15, 0.7].map((dx) => (
        <group key={dx} position={[bx + dx, 0.82, -0.2]}>
          <RoundedBox args={[0.38, 0.2, 0.38]} radius={0.015} smoothness={2} position={[0, 0.1, 0]}>
            <meshStandardMaterial color="#B9BDC2" metalness={0.3} roughness={0.5} />
          </RoundedBox>
          <mesh position={[0, 0.202, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.13, 24]} />
            <meshStandardMaterial color="#1B1C1F" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.204, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.125, 0.135, 24]} />
            <meshStandardMaterial {...M.steel} />
          </mesh>
        </group>
      ))}
      {/* A fenced yard on the far side, with the site's own generator */}
      <group position={[-1.35, 0, 0]}>
        <RoundedBox args={[0.6, 0.38, 0.4]} radius={0.02} smoothness={2} position={[0, 0.19, 0.05]}>
          <meshStandardMaterial color="#8A9488" metalness={0.45} roughness={0.5} />
        </RoundedBox>
        <mesh position={[0.18, 0.45, 0.05]}>
          <cylinderGeometry args={[0.025, 0.025, 0.16, 10]} />
          <meshStandardMaterial {...M.darkMetal} />
        </mesh>
        <Fence w={1.0} d={1.2} h={0.42} />
      </group>
    </group>
  );
}

function Fence({ w, d, h }: { w: number; d: number; h: number }) {
  const posts: [number, number][] = [];
  for (let i = 0; i <= 4; i++) {
    posts.push([-w / 2 + (i * w) / 4, -d / 2]);
    posts.push([-w / 2 + (i * w) / 4, d / 2]);
  }
  for (let i = 1; i < 4; i++) posts.push([-w / 2, -d / 2 + (i * d) / 4]);
  const sides: [number, number, number, number][] = [
    [0, -d / 2, w, 0],
    [0, d / 2, w, 0],
    [-w / 2, 0, d, Math.PI / 2],
  ];
  return (
    <group>
      {posts.map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, h / 2, z]}>
          <cylinderGeometry args={[0.012, 0.012, h, 6]} />
          <meshStandardMaterial {...M.steel} />
        </mesh>
      ))}
      {sides.map(([x, z, len, r]) => (
        <group key={`${x}${z}`} position={[x, 0, z]} rotation={[0, r, 0]}>
          <mesh position={[0, h, 0]}>
            <boxGeometry args={[len, 0.012, 0.012]} />
            <meshStandardMaterial {...M.steel} />
          </mesh>
          {/* Chain-link, faint */}
          <mesh position={[0, h / 2, 0]} raycast={() => null}>
            <planeGeometry args={[len, h]} />
            <meshBasicMaterial color="#9AA0A6" wireframe transparent opacity={0.18} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * The photo
 * ------------------------------------------------------------------------- */

function PathTube({ c, color, opacity }: { c: Curve; color: string; opacity: number }) {
  const geo = useMemo(() => new THREE.TubeGeometry(c, 120, 0.022, 6, false), [c]);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <mesh geometry={geo} raycast={() => null}>
      <meshBasicMaterial color={color} transparent opacity={opacity} toneMapped={false} depthWrite={false} />
    </mesh>
  );
}

function PhotoCard({ position, brand }: { position: V3; brand: SceneBrand }) {
  return (
    <group position={position} rotation={[-0.45, 0, 0]}>
      <mesh raycast={() => null}>
        <planeGeometry args={[0.38, 0.3]} />
        <meshBasicMaterial color="#F3EFE6" toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.02, 0.002]} raycast={() => null}>
        <planeGeometry args={[0.32, 0.2]} />
        <meshBasicMaterial color={brand.accent} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function PhotoTrip({ stage, palette, brand, reducedMotion }: { stage: PhotoStage; palette: ScenePalette; brand: SceneBrand; reducedMotion: boolean }) {
  const hop = stage === "up" || stage === "store" || stage === "copy" ? stage : null;
  const passed = (s: "up" | "store" | "copy") => PHOTO_ORDER.indexOf(stage) > PHOTO_ORDER.indexOf(s);
  return (
    <group>
      {(["up", "store", "copy"] as const).map((s) =>
        stage === s ? (
          <PathTube key={s} c={PHOTO_CURVES[s]} color={palette.signal} opacity={0.45} />
        ) : stage !== "idle" && passed(s) ? (
          <PathTube key={s} c={PHOTO_CURVES[s]} color={palette.ok} opacity={0.22} />
        ) : null
      )}
      {hop && <Packet key={hop} c={PHOTO_CURVES[hop]} color={palette.signal} reducedMotion={reducedMotion} />}
      {(stage === "copy" || stage === "done") && <PhotoCard position={[TARGET[0], 2.15, TARGET[2] + 0.2]} brand={brand} />}
      {stage === "done" && <PhotoCard position={[BACKUP[0] + 0.35, 1.25, BACKUP[2] + 0.2]} brand={brand} />}
    </group>
  );
}

/** The photo itself, crossing one hop. Remounted for each hop. */
function Packet({ c, color, reducedMotion }: { c: Curve; color: string; reducedMotion: boolean }) {
  const ref = useRef<THREE.Mesh>(null);
  const start = useRef<number | null>(null);
  const [from] = useState(() => c.getPointAt(0));
  useEffect(() => {
    start.current = null;
  }, [c]);
  useFrame(({ clock }) => {
    const m = ref.current;
    if (!m) return;
    if (start.current === null) start.current = clock.getElapsedTime();
    const dur = (PHOTO_STEP_MS / 1000) * 0.92;
    const u = reducedMotion ? 1 : Math.min(1, (clock.getElapsedTime() - start.current) / dur);
    const e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
    c.getPointAt(e, m.position);
  });
  return (
    <mesh ref={ref} position={from} raycast={() => null}>
      <sphereGeometry args={[0.13, 20, 16]} />
      <meshBasicMaterial color={color} toneMapped={false} />
    </mesh>
  );
}
