"use client";

// The corner of a maker space the printer lives in. One scene unit is 50 mm,
// the same as the printer, so the bench, the lamp and the spools are to scale
// with it. The bench top is at y = 0 (the printer's feet stand on it) and the
// floor is 0.9 m below. Everything here is left out of the camera's framing,
// so the printer stays the subject and the room runs off the edges of the
// frame: a butcher-block workbench against two painted walls, a pegboard of
// tools, a lamp aimed at the bed, a riser of filament spools with spare boxes
// under it, a power strip with both cords run to it, a few finished prints,
// a bin of failed ones, a mug and a window onto the night.

import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { CableTube, CutawayWall, M, PlankFloor, glow, type V3 } from "../kit";

/** Floor height: a workbench top is 0.9 m up. */
const FLOOR_Y = -18;
const BENCH = { x0: -12.4, x1: 17.6, z0: -6, z1: 7, thick: 0.8 } as const;
const BENCH_W = BENCH.x1 - BENCH.x0;
const BENCH_D = BENCH.z1 - BENCH.z0;
const BENCH_CX = (BENCH.x0 + BENCH.x1) / 2;
const BENCH_CZ = (BENCH.z0 + BENCH.z1) / 2;
const WALL_T = 0.6;
const WALL_H = 48;
const BACK_WALL_X = 3.8;
const LEFT_WALL_Z = 1.5;

/** The lamp: base on the bench, elbow, head, and the point it's aimed at (the middle of the bed). */
const LAMP_BASE: V3 = [-6.4, 0, -4.4];
const LAMP_FOOT: V3 = [LAMP_BASE[0], 0.3, LAMP_BASE[2]];
const LAMP_ELBOW: V3 = [-6.6, 7.4, -3.4];
const LAMP_HEAD: V3 = [-4.7, 8.6, -0.2];
const LAMP_AIM: V3 = [-0.3, 1.6, 1.6];
const WARM = "#FFD9A6";

/** Filament colors on the riser: natural plastics, not signals. */
const SPOOL_COLORS = ["#E2702A", "#ECE8DF", "#2A2B2F", "#2A8C8C"];
const SPOOL_X = [7.9, 10.1, 12.3, 14.5];
const SPOOL_Y = 6.8;
const SPOOL_Z = -4.25;
const SPOOL_R = 1.9;

/** Cords along the back of the bench to the power strip, with a little slack. */
const PRINTER_CORD = [
  [-2.6, 0.55, -1.3],
  [-2.4, 0.08, -2.7],
  [-1.7, 0.08, -4.5],
  [-0.4, 0.08, -4.95],
  [0.3, 0.92, -5.45],
].map((p) => new THREE.Vector3(...p));
const LAMP_CORD = [
  [-6.4, 0.08, -5.0],
  [-4.6, 0.08, -5.55],
  [-1.6, 0.08, -5.7],
  [0.9, 0.1, -5.75],
  [1.5, 0.92, -5.45],
].map((p) => new THREE.Vector3(...p));

/* ----------------------------------------------------------------------------
 * Helpers
 * ------------------------------------------------------------------------- */

/** A box, turned and moved into place, ready to merge. */
function box(w: number, h: number, d: number, x: number, y: number, z: number, ry = 0, rz = 0): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rz) g.rotateZ(rz);
  if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  return g;
}

/** Many shapes in one geometry, so a piece of furniture is one draw. */
function merge(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const g = mergeGeometries(parts) ?? new THREE.BufferGeometry();
  parts.forEach((p) => p.dispose());
  return g;
}

function useDisposed<T extends { dispose: () => void }>(value: T): T {
  useEffect(() => () => value.dispose(), [value]);
  return value;
}

/** A rod between two points (a lamp arm). */
function Rod({ a, b, r, children }: { a: V3; b: V3; r: number; children: React.ReactNode }) {
  const { pos, quat, len } = useMemo(() => {
    const va = new THREE.Vector3(...a);
    const vb = new THREE.Vector3(...b);
    const dir = vb.clone().sub(va);
    const length = dir.length();
    return {
      pos: va.clone().add(vb).multiplyScalar(0.5).toArray() as V3,
      quat: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()),
      len: length,
    };
  }, [a, b]);
  return (
    <mesh position={pos} quaternion={quat}>
      <cylinderGeometry args={[r, r, len, 12]} />
      {children}
    </mesh>
  );
}

/** Pegboard: hardboard with a hole every inch, drawn once. */
function usePegboard(): THREE.CanvasTexture {
  const tex = useMemo(() => {
    const n = 128;
    const canvas = document.createElement("canvas");
    canvas.width = n;
    canvas.height = n;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#A27C55";
      ctx.fillRect(0, 0, n, n);
      ctx.fillStyle = "#2A1E14";
      for (let i = 0; i < 4; i++) {
        for (let j = 0; j < 4; j++) {
          ctx.beginPath();
          ctx.arc(16 + i * 32, 16 + j * 32, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  }, []);
  return useDisposed(tex);
}

/** Fine layer lines, for a print that should look printed. */
function useLayerLines(color: string, repeat: number): THREE.CanvasTexture {
  const tex = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 4;
    canvas.height = 8;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      const c = new THREE.Color(color);
      ctx.fillStyle = `#${c.getHexString()}`;
      ctx.fillRect(0, 0, 4, 8);
      ctx.fillStyle = `#${c.clone().multiplyScalar(0.82).getHexString()}`;
      ctx.fillRect(0, 6, 4, 2);
    }
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1, repeat);
    return t;
  }, [color, repeat]);
  return useDisposed(tex);
}

/** One draw for many copies of a shape, each with its own place and, optionally, color. */
function Instances({
  geometry,
  matrices,
  colors,
  children,
}: {
  geometry: THREE.BufferGeometry;
  matrices: THREE.Matrix4[];
  colors?: THREE.Color[];
  children: React.ReactNode;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    matrices.forEach((mat, i) => m.setMatrixAt(i, mat));
    m.instanceMatrix.needsUpdate = true;
    if (colors) {
      colors.forEach((c, i) => m.setColorAt(i, c));
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
    m.computeBoundingSphere();
  }, [matrices, colors]);
  return (
    <instancedMesh ref={ref} args={[geometry, undefined, matrices.length]}>
      {children}
    </instancedMesh>
  );
}

/* ----------------------------------------------------------------------------
 * The set
 * ------------------------------------------------------------------------- */

/**
 * A phone or a low-memory device gets the room without its small props (the
 * tools on the pegboard, the finished prints, the bin, the mug, the power
 * strip): the bench, the walls, the lamp and the spools still set the scene,
 * for about half the draws.
 */
function useLiteRoom(): boolean {
  const [lite] = useState(() => {
    if (typeof window === "undefined") return false;
    const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
    const phone = window.matchMedia("(pointer: coarse)").matches && Math.min(window.innerWidth, window.innerHeight) < 600;
    return phone || memory <= 4 || (navigator.hardwareConcurrency ?? 8) <= 4;
  });
  return lite;
}

export const MakerCorner = memo(function MakerCorner() {
  const lite = useLiteRoom();
  return (
    <group userData={{ noFit: true }}>
      <Room />
      <Workbench />
      <BackWall lite={lite} />
      <LeftWall />
      <DeskLamp />
      <SpoolRiser />
      {!lite && (
        <>
          <PowerStrip />
          <FinishedPrints />
          <FailBin />
          <Mug />
        </>
      )}
    </group>
  );
});

/** A sealed concrete floor, far below in the fog. */
function Room() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[BENCH_CX, FLOOR_Y, 2]}>
      <planeGeometry args={[64, 44]} />
      <meshStandardMaterial color="#56534F" roughness={0.92} metalness={0} />
    </mesh>
  );
}

/** A butcher-block top on a wooden frame, with a lower shelf. */
function Workbench() {
  const frame = useDisposed(
    useMemo(() => {
      const legH = -FLOOR_Y - BENCH.thick;
      const legY = FLOOR_Y + legH / 2;
      const parts: THREE.BufferGeometry[] = [];
      for (const x of [BENCH.x0 + 1.0, BENCH.x1 - 1.0]) {
        for (const z of [BENCH.z0 + 1.0, BENCH.z1 - 1.0]) parts.push(box(1.4, legH, 1.4, x, legY, z));
      }
      // Aprons under the top, and rails for the lower shelf.
      for (const y of [-1.7, -14.9]) {
        parts.push(box(BENCH_W - 2.6, 1.4, 0.5, BENCH_CX, y, BENCH.z1 - 1.0));
        parts.push(box(BENCH_W - 2.6, 1.4, 0.5, BENCH_CX, y, BENCH.z0 + 1.0));
      }
      parts.push(box(BENCH_W - 1.6, 0.4, BENCH_D - 1.6, BENCH_CX, -14.0, BENCH_CZ));
      return merge(parts);
    }, [])
  );
  return (
    <group>
      <mesh position={[BENCH_CX, -BENCH.thick / 2, BENCH_CZ]}>
        <boxGeometry args={[BENCH_W, BENCH.thick, BENCH_D]} />
        <meshStandardMaterial color="#A97C4F" roughness={0.62} metalness={0} />
      </mesh>
      <PlankFloor size={[BENCH_W, BENCH_D]} position={[BENCH_CX, 0.002, BENCH_CZ]} tone="#B78A58" boardsAcross={16} />
      <mesh geometry={frame}>
        <meshStandardMaterial color="#7A5A3C" roughness={0.7} metalness={0} />
      </mesh>
    </group>
  );
}

/** The wall behind the bench, with a pegboard of the tools a printer needs. */
function BackWall({ lite }: { lite: boolean }) {
  const peg = usePegboard();
  const board = useMemo(() => {
    const t = peg.clone();
    // A hole every 0.5 units (an inch); the canvas holds four.
    t.repeat.set(7.6 / 2, 10 / 2);
    t.needsUpdate = true;
    return t;
  }, [peg]);
  useEffect(() => () => board.dispose(), [board]);
  return (
    <CutawayWall size={[34.4, WALL_H, WALL_T]} position={[BACK_WALL_X, FLOOR_Y, BENCH.z0 - WALL_T / 2]} outside="back" color="#4A5260">
      {/* Inside here: x and y as in the room, z out from the wall's face. */}
      <group position={[-BACK_WALL_X, -FLOOR_Y, 0]}>
        <mesh position={[-8.1, 6.8, 0.46]}>
          <boxGeometry args={[7.6, 10, 0.12]} />
          <meshStandardMaterial map={board} roughness={0.85} metalness={0} />
        </mesh>

        {!lite && (
          <>
        {/* Print scraper: a wide steel blade on a rubber grip */}
        <group position={[-11.0, 0, 0.62]}>
          <mesh position={[0, 9.9, 0]}>
            <boxGeometry args={[0.42, 1.9, 0.3]} />
            <meshStandardMaterial color="#B8402F" roughness={0.75} />
          </mesh>
          <mesh position={[0, 8.2, 0]}>
            <boxGeometry args={[1.3, 1.5, 0.04]} />
            <meshStandardMaterial {...M.steel} />
          </mesh>
        </group>

        {/* Calipers, for measuring prints */}
        <group position={[-9.6, 0, 0.6]}>
          <mesh position={[0, 7.6, 0]}>
            <boxGeometry args={[0.34, 4.8, 0.07]} />
            <meshStandardMaterial {...M.steel} />
          </mesh>
          <mesh position={[-0.45, 9.86, 0]}>
            <boxGeometry args={[0.9, 0.28, 0.07]} />
            <meshStandardMaterial {...M.steel} />
          </mesh>
          <mesh position={[-0.4, 9.2, 0.02]}>
            <boxGeometry args={[0.8, 0.26, 0.07]} />
            <meshStandardMaterial {...M.steel} />
          </mesh>
          <mesh position={[0.08, 8.55, 0.1]}>
            <boxGeometry args={[0.8, 1.0, 0.2]} />
            <meshStandardMaterial color="#2E3136" roughness={0.6} />
          </mesh>
          <mesh position={[0.08, 8.7, 0.205]}>
            <planeGeometry args={[0.58, 0.32]} />
            <meshStandardMaterial color="#AEB8A4" roughness={0.5} />
          </mesh>
        </group>

        {/* Flush cutters, for trimming filament */}
        <group position={[-8.0, 0, 0.6]}>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.2, 8.9, 0]} rotation={[0, 0, s * 0.12]}>
              <boxGeometry args={[0.24, 2.3, 0.2]} />
              <meshStandardMaterial color="#2E6DB4" roughness={0.7} />
            </mesh>
          ))}
          <mesh position={[0, 10.4, 0]}>
            <boxGeometry args={[0.44, 0.8, 0.14]} />
            <meshStandardMaterial {...M.darkMetal} />
          </mesh>
        </group>

        {/* Blue painter's tape on a peg */}
        <mesh position={[-5.2, 10.2, 0.95]} scale={[1, 1, 1.7]}>
          <torusGeometry args={[0.52, 0.2, 10, 28]} />
          <meshStandardMaterial color="#3A7BD5" roughness={0.85} />
        </mesh>
        <mesh position={[-5.2, 10.6, 0.9]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.06, 0.06, 0.9, 8]} />
          <meshStandardMaterial {...M.steel} />
        </mesh>

        {/* A steel rule along the bottom */}
        <mesh position={[-8.4, 3.0, 0.56]}>
          <boxGeometry args={[6.0, 0.5, 0.04]} />
          <meshStandardMaterial {...M.aluminum} />
        </mesh>

          </>
        )}

        {/* A wall outlet behind the power strip */}
        <mesh position={[3.4, 2.4, 0.04]}>
          <boxGeometry args={[0.9, 1.4, 0.08]} />
          <meshStandardMaterial color="#E6E3DC" roughness={0.6} />
        </mesh>
      </group>
    </CutawayWall>
  );
}

/** The side wall, with a window onto the night. */
function LeftWall() {
  const frame = useDisposed(
    useMemo(() => {
      // In the wall's own frame: x runs along the wall, y up from the floor, z into the room.
      const cx = LEFT_WALL_Z; // the window's middle sits at room z = 0
      const y0 = 22.5;
      const y1 = 33.5;
      const w = 9;
      const cy = (y0 + y1) / 2;
      return merge([
        box(w + 0.5, 0.5, 0.3, cx, y1, 0.15),
        box(w + 0.5, 0.5, 0.3, cx, y0, 0.15),
        box(0.5, y1 - y0, 0.3, cx - w / 2, cy, 0.15),
        box(0.5, y1 - y0, 0.3, cx + w / 2, cy, 0.15),
        box(0.25, y1 - y0, 0.2, cx, cy, 0.1),
        box(w, 0.25, 0.2, cx, cy + 1.2, 0.1),
        // The sill
        box(w + 1.2, 0.3, 0.9, cx, y0 - 0.35, 0.45),
      ]);
    }, [])
  );
  const sky = useMemo(() => glow("#2B4C86", 0.45), []);
  return (
    <CutawayWall
      size={[16.2, WALL_H, WALL_T]}
      position={[BENCH.x0 - WALL_T / 2, FLOOR_Y, LEFT_WALL_Z]}
      rotation={[0, Math.PI / 2, 0]}
      outside="back"
      color="#4A5260"
    >
      <mesh position={[LEFT_WALL_Z, 28, 0.04]}>
        <planeGeometry args={[9, 11]} />
        <meshBasicMaterial color={sky} toneMapped={false} />
      </mesh>
      <mesh geometry={frame}>
        <meshStandardMaterial color="#E4E1DA" roughness={0.6} metalness={0} />
      </mesh>
    </CutawayWall>
  );
}

/** An architect's lamp on the bench, aimed at the bed, with a real warm light. */
function DeskLamp() {
  const aim = useMemo(() => new THREE.Object3D(), []);
  const shade = useMemo(() => {
    const head = new THREE.Vector3(...LAMP_HEAD);
    const dir = new THREE.Vector3(...LAMP_AIM).sub(head).normalize();
    return {
      quat: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir),
      at: (d: number) => head.clone().addScaledVector(dir, d).toArray() as V3,
    };
  }, []);
  const bulb = useMemo(() => glow(WARM, 2.4), []);
  return (
    <group>
      <mesh position={[LAMP_BASE[0], 0.15, LAMP_BASE[2]]}>
        <cylinderGeometry args={[0.8, 0.9, 0.3, 28]} />
        <meshStandardMaterial color="#202227" roughness={0.5} metalness={0.4} />
      </mesh>
      <Rod a={LAMP_FOOT} b={LAMP_ELBOW} r={0.1}>
        <meshStandardMaterial color="#202227" roughness={0.45} metalness={0.4} />
      </Rod>
      <Rod a={LAMP_ELBOW} b={LAMP_HEAD} r={0.09}>
        <meshStandardMaterial color="#202227" roughness={0.45} metalness={0.4} />
      </Rod>
      {[LAMP_ELBOW, LAMP_HEAD].map((p) => (
        <mesh key={p.join()} position={p}>
          <sphereGeometry args={[0.2, 14, 10]} />
          <meshStandardMaterial {...M.darkMetal} />
        </mesh>
      ))}
      {/* The shade, pale inside, with the bulb glowing in it */}
      <group position={shade.at(0.55)} quaternion={shade.quat}>
        <mesh>
          <cylinderGeometry args={[0.3, 0.9, 1.1, 28, 1, true]} />
          <meshStandardMaterial color="#202227" roughness={0.45} metalness={0.4} side={THREE.FrontSide} />
        </mesh>
        <mesh>
          <cylinderGeometry args={[0.28, 0.87, 1.08, 28, 1, true]} />
          <meshStandardMaterial color="#F1E9DA" roughness={0.7} side={THREE.BackSide} emissive={WARM} emissiveIntensity={0.35} />
        </mesh>
        <mesh position={[0, 0.1, 0]}>
          <sphereGeometry args={[0.3, 16, 12]} />
          <meshBasicMaterial color={bulb} toneMapped={false} />
        </mesh>
      </group>
      <primitive object={aim} position={LAMP_AIM} />
      <spotLight position={shade.at(0.7)} target={aim} color={WARM} intensity={34} angle={0.62} penumbra={0.85} decay={2} distance={0} />
    </group>
  );
}

/** A plywood riser at the back right with four spools on it and spare filament boxes under it. */
function SpoolRiser() {
  const riser = useDisposed(
    useMemo(() => {
      const x0 = 6.6;
      const x1 = 15.6;
      const cx = (x0 + x1) / 2;
      return merge([
        box(x1 - x0, 0.3, 3.3, cx, 4.75, SPOOL_Z),
        box(0.3, 4.6, 3.3, x0 + 0.15, 2.3, SPOOL_Z),
        box(0.3, 4.6, 3.3, x1 - 0.15, 2.3, SPOOL_Z),
      ]);
    }, [])
  );
  const cartons = useDisposed(
    useMemo(
      () =>
        merge([
          box(3.9, 1.45, 3.0, 9.0, 0.73, SPOOL_Z - 0.05),
          box(3.9, 1.45, 3.0, 9.05, 2.19, SPOOL_Z - 0.05, 0.04),
          box(3.9, 1.45, 3.0, 13.2, 0.73, SPOOL_Z - 0.05),
        ]),
      []
    )
  );
  const spools = useMemo(() => {
    const flange = new THREE.CylinderGeometry(SPOOL_R, SPOOL_R, 0.08, 40).rotateZ(Math.PI / 2);
    const wound = new THREE.CylinderGeometry(SPOOL_R - 0.25, SPOOL_R - 0.25, 1.14, 40).rotateZ(Math.PI / 2);
    const hub = new THREE.CylinderGeometry(0.5, 0.5, 1.34, 20).rotateZ(Math.PI / 2);
    const at = (x: number) => new THREE.Matrix4().makeTranslation(x, SPOOL_Y, SPOOL_Z);
    return {
      flange,
      wound,
      hub,
      flanges: SPOOL_X.flatMap((x) => [at(x - 0.61), at(x + 0.61)]),
      centers: SPOOL_X.map(at),
      colors: SPOOL_COLORS.map((c) => new THREE.Color(c)),
    };
  }, []);
  useEffect(
    () => () => {
      spools.flange.dispose();
      spools.wound.dispose();
      spools.hub.dispose();
    },
    [spools]
  );
  return (
    <group>
      <mesh geometry={riser}>
        <meshStandardMaterial color="#C49C6C" roughness={0.7} metalness={0} />
      </mesh>
      <mesh geometry={cartons}>
        <meshStandardMaterial color="#B08A5E" roughness={0.9} metalness={0} />
      </mesh>
      {/* A colored label on each carton says what's inside */}
      {[
        [9.0, 0.73, SPOOL_COLORS[0]],
        [9.05, 2.19, SPOOL_COLORS[3]],
        [13.2, 0.73, SPOOL_COLORS[1]],
      ].map(([x, y, c]) => (
        <mesh key={`${x}${y}`} position={[x as number, y as number, SPOOL_Z + 1.46]}>
          <boxGeometry args={[2.2, 0.6, 0.02]} />
          <meshStandardMaterial color={c as string} roughness={0.6} />
        </mesh>
      ))}
      <Instances geometry={spools.flange} matrices={spools.flanges}>
        <meshStandardMaterial color="#8E6B48" roughness={0.85} metalness={0} />
      </Instances>
      <Instances geometry={spools.wound} matrices={spools.centers} colors={spools.colors}>
        <meshStandardMaterial roughness={0.45} metalness={0.05} />
      </Instances>
      <Instances geometry={spools.hub} matrices={spools.centers}>
        <meshStandardMaterial color="#3A2E22" roughness={0.8} metalness={0} />
      </Instances>
    </group>
  );
}

/** The power strip at the back, the printer and the lamp plugged into it. */
function PowerStrip() {
  const plugs = useDisposed(
    useMemo(
      () =>
        merge([
          // Four sockets, two with plugs in them.
          ...[0.3, 1.5, 2.7, 3.9].map((x) => box(0.7, 0.02, 0.62, x, 0.61, -5.2)),
          box(0.62, 0.5, 0.55, 0.3, 0.86, -5.2),
          box(0.62, 0.5, 0.55, 1.5, 0.86, -5.2),
        ]),
      []
    )
  );
  const lit = useMemo(() => glow("#FF6A3D", 1.4), []);
  return (
    <group>
      <RoundedBox args={[5.6, 0.6, 1.0]} radius={0.12} position={[2.4, 0.3, -5.2]}>
        <meshStandardMaterial {...M.whitePlastic} />
      </RoundedBox>
      <mesh geometry={plugs}>
        <meshStandardMaterial {...M.blackPlastic} />
      </mesh>
      {/* The lit switch */}
      <mesh position={[4.8, 0.63, -5.2]}>
        <boxGeometry args={[0.36, 0.08, 0.5]} />
        <meshBasicMaterial color={lit} toneMapped={false} />
      </mesh>
      <CableTube points={PRINTER_CORD} color="#16171A" radius={0.07} />
      <CableTube points={LAMP_CORD} color="#16171A" radius={0.06} />
    </group>
  );
}

/** A few things this printer has made, on the front of the bench. */
function FinishedPrints() {
  const geo = useMemo(() => {
    // A little tug: the boat everyone prints first to test a printer.
    const boat = merge([
      box(2.0, 0.6, 0.95, 0, 0.3, 0),
      box(0.7, 0.5, 0.8, 1.1, 0.25, 0, 0, 0.5),
      box(0.9, 0.65, 0.75, -0.25, 0.92, 0),
      box(1.05, 0.1, 0.85, -0.25, 1.3, 0),
      new THREE.CylinderGeometry(0.14, 0.14, 0.6, 12).translate(0.45, 0.9, 0),
    ]);
    // A spiral-mode vase: a lathe of the profile, open at the top.
    const vase = new THREE.LatheGeometry(
      [
        [0, 0],
        [0.7, 0],
        [0.85, 0.4],
        [0.95, 1.0],
        [0.82, 1.7],
        [0.56, 2.2],
        [0.62, 2.6],
      ].map(([r, y]) => new THREE.Vector2(r, y)),
      32
    );
    // A small 12-tooth gear, lying flat.
    const shape = new THREE.Shape();
    for (let k = 0; k < 48; k++) {
      const a = (k / 48) * Math.PI * 2;
      const r = k % 4 < 2 ? 0.9 : 0.74;
      if (k === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    const hole = new THREE.Path();
    hole.absarc(0, 0, 0.2, 0, Math.PI * 2, true);
    shape.holes.push(hole);
    const gear = new THREE.ExtrudeGeometry(shape, { depth: 0.3, bevelEnabled: false, curveSegments: 12 }).rotateX(-Math.PI / 2);
    return { boat, vase, gear };
  }, []);
  useEffect(
    () => () => {
      geo.boat.dispose();
      geo.vase.dispose();
      geo.gear.dispose();
    },
    [geo]
  );
  const lines = useLayerLines("#2A8C8C", 44);
  return (
    <group>
      <mesh geometry={geo.boat} position={[7.0, 0, 4.4]} rotation={[0, -0.5, 0]}>
        <meshStandardMaterial color="#E2702A" roughness={0.55} metalness={0} />
      </mesh>
      <mesh geometry={geo.vase} position={[9.4, 0, 2.6]}>
        <meshStandardMaterial map={lines} roughness={0.5} metalness={0} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={geo.gear} position={[9.1, 0, 5.4]} rotation={[0, 0.3, 0]}>
        <meshStandardMaterial color="#ECE8DF" roughness={0.55} metalness={0} />
      </mesh>
    </group>
  );
}

/** A plastic tote of prints that went wrong: spaghetti, and one that let go of the bed. */
function FailBin() {
  const geo = useMemo(() => {
    const w = 3.8;
    const h = 2.0;
    const d = 2.8;
    const t = 0.12;
    return {
      tote: merge([
        box(w, t, d, 0, t / 2, 0),
        box(w, h, t, 0, h / 2, d / 2 - t / 2),
        box(w, h, t, 0, h / 2, -d / 2 + t / 2),
        box(t, h, d - 2 * t, w / 2 - t / 2, h / 2, 0),
        box(t, h, d - 2 * t, -w / 2 + t / 2, h / 2, 0),
      ]),
      tangle: new THREE.TorusKnotGeometry(0.62, 0.035, 220, 5, 7, 11),
      tangle2: new THREE.TorusKnotGeometry(0.5, 0.03, 180, 5, 5, 9),
    };
  }, []);
  useEffect(
    () => () => {
      geo.tote.dispose();
      geo.tangle.dispose();
      geo.tangle2.dispose();
    },
    [geo]
  );
  return (
    <group position={[-8.6, 0, 3.1]} rotation={[0, 0.15, 0]}>
      <mesh geometry={geo.tote}>
        <meshStandardMaterial color="#4B6F8E" roughness={0.6} metalness={0} />
      </mesh>
      {/* Spaghetti: what a print turns into when it comes loose */}
      <mesh geometry={geo.tangle} position={[-0.7, 1.75, 0]} scale={[1.25, 0.75, 1.0]} rotation={[0.3, 0, 0.2]}>
        <meshStandardMaterial color="#E2702A" roughness={0.5} />
      </mesh>
      <mesh geometry={geo.tangle2} position={[0.75, 1.65, 0.35]} scale={[1, 0.8, 1]} rotation={[-0.4, 0.5, 0]}>
        <meshStandardMaterial color="#ECE8DF" roughness={0.5} />
      </mesh>
      {/* Half a print, warped where it lifted off the bed */}
      <mesh position={[0.85, 1.55, -0.55]} rotation={[0.25, 0.4, 0.55]}>
        <boxGeometry args={[1.3, 1.0, 0.9]} />
        <meshStandardMaterial color="#2A8C8C" roughness={0.55} />
      </mesh>
    </group>
  );
}

/** Somebody's coffee. */
function Mug() {
  return (
    <group position={[-5.4, 0, 5.4]} rotation={[0, -0.7, 0]}>
      <mesh position={[0, 0.93, 0]}>
        <cylinderGeometry args={[0.78, 0.72, 1.85, 28, 1, true]} />
        <meshStandardMaterial color="#E6E0D4" roughness={0.4} metalness={0} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 1.55, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.76, 28]} />
        <meshStandardMaterial color="#2B1D14" roughness={0.3} />
      </mesh>
      <mesh position={[0.82, 0.95, 0]}>
        <torusGeometry args={[0.42, 0.11, 10, 24]} />
        <meshStandardMaterial color="#E6E0D4" roughness={0.4} metalness={0} />
      </mesh>
    </group>
  );
}
