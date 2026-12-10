"use client";

// Shared hardware for the 3D scenes, so every scene draws a router, a switch
// or a phone the same way. Built from simple shapes to real proportions (a
// rack unit is wider than it is tall, a switch has a row of RJ45 ports, a
// singlemode fiber jacket is yellow), with materials that read as metal,
// plastic and glass under the stage's studio light.

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import type { ScenePalette } from "./theme";

export type V3 = [number, number, number];

// Roughness is kept at a satin level or above: mirror-smooth metal catches
// the studio's light panels as hot white lines along every bevel (glare).
export const M = {
  aluminum: { color: "#C2C6CB", metalness: 0.8, roughness: 0.5 },
  darkMetal: { color: "#3A3D42", metalness: 0.75, roughness: 0.48 },
  rackSteel: { color: "#24262B", metalness: 0.65, roughness: 0.52 },
  blackPlastic: { color: "#1B1C1F", metalness: 0.08, roughness: 0.6 },
  gloss: { color: "#141416", metalness: 0.25, roughness: 0.3 },
  whitePlastic: { color: "#D6D5D0", metalness: 0.04, roughness: 0.55 },
  wood: { color: "#5A4030", metalness: 0.02, roughness: 0.7 },
  steel: { color: "#CDD0D4", metalness: 0.9, roughness: 0.4 },
} as const;

/** Real cable jackets. */
export const CABLE = {
  ethernet: "#2F6FD6",
  ethernetDead: "#4A4E57",
  fiber: "#E8B923",
  coax: "#16171A",
  power: "#16171A",
} as const;

export const OFF = "#2B2D33";

/* ----------------------------------------------------------------------------
 * Little pieces
 * ------------------------------------------------------------------------- */

/** A status light that blinks with traffic. Steady when motion is reduced. */
export function Led({
  position,
  color,
  on = true,
  blink = false,
  size = 0.035,
  reducedMotion = false,
  seed = 0,
}: {
  position: V3;
  color: string;
  on?: boolean;
  blink?: boolean;
  size?: number;
  reducedMotion?: boolean;
  seed?: number;
}) {
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(({ clock }) => {
    if (!mat.current) return;
    if (!on) {
      mat.current.opacity = 1;
      return;
    }
    mat.current.opacity = blink && !reducedMotion ? (Math.sin(clock.getElapsedTime() * (7 + seed * 5) + seed * 20) > -0.3 ? 1 : 0.2) : 1;
  });
  return (
    <mesh position={position}>
      <boxGeometry args={[size, size * 0.6, 0.008]} />
      <meshBasicMaterial ref={mat} color={on ? color : OFF} transparent toneMapped={false} />
    </mesh>
  );
}

/** A screen that glows when the device is up and goes dark when it isn't. */
export function Screen({ w, h, on, color, position, rotation }: { w: number; h: number; on: boolean; color: string; position?: V3; rotation?: V3 }) {
  return (
    <mesh position={position} rotation={rotation}>
      <planeGeometry args={[w, h]} />
      <meshBasicMaterial color={on ? color : "#0A0B0D"} toneMapped={false} />
    </mesh>
  );
}

/** A row of RJ45 sockets on a front panel, facing +z. */
export function RJ45Row({ count, x0, y, z, pitch = 0.075, lit = 0, palette, reducedMotion }: { count: number; x0: number; y: number; z: number; pitch?: number; lit?: number; palette: ScenePalette; reducedMotion: boolean }) {
  return (
    <group>
      {Array.from({ length: count }, (_, i) => (
        <group key={i} position={[x0 + i * pitch, y, z]}>
          <mesh>
            <boxGeometry args={[0.055, 0.045, 0.01]} />
            <meshStandardMaterial color="#060607" roughness={0.9} />
          </mesh>
          <Led position={[0.017, 0.032, 0.006]} color={palette.ok} on={i < lit} blink size={0.014} reducedMotion={reducedMotion} seed={i / count} />
        </group>
      ))}
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * Network gear
 * ------------------------------------------------------------------------- */

/** "The internet": a wireframe globe, the same in every scene. */
export function InternetGlobe({ radius = 1.1, palette, reducedMotion }: { radius?: number; palette: ScenePalette; reducedMotion: boolean }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, d) => {
    if (ref.current && !reducedMotion) ref.current.rotation.y += d * 0.15;
  });
  return (
    <group ref={ref}>
      <mesh>
        <sphereGeometry args={[radius * 0.96, 48, 32]} />
        <meshStandardMaterial color={palette.raised} roughness={0.6} metalness={0.1} />
      </mesh>
      <mesh>
        <icosahedronGeometry args={[radius, 3]} />
        <meshBasicMaterial color={palette.signal} wireframe transparent opacity={0.35} />
      </mesh>
    </group>
  );
}

/** A 19" rack unit, front facing +z. Width 1.2, height 0.2 per U. */
export function RackUnit({
  kind,
  live,
  palette,
  accent,
  reducedMotion,
}: {
  kind: "modem" | "firewall" | "router" | "core" | "server" | "patch";
  live: boolean;
  palette: ScenePalette;
  accent: string;
  reducedMotion: boolean;
}) {
  const h = kind === "server" ? 0.36 : 0.2;
  const W = 1.2;
  const D = 0.9;
  const front = D / 2 + 0.002;
  const body = kind === "firewall" ? "#2A1E1E" : kind === "modem" ? "#1E2127" : M.rackSteel.color;
  return (
    <group>
      <RoundedBox args={[W, h, D]} radius={0.015} smoothness={2}>
        <meshStandardMaterial color={body} metalness={0.7} roughness={0.42} />
      </RoundedBox>
      {/* Rack ears */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (W / 2 + 0.03), 0, front - 0.01]}>
          <boxGeometry args={[0.06, h, 0.02]} />
          <meshStandardMaterial {...M.steel} />
        </mesh>
      ))}
      {/* Brand strip on the left of the faceplate */}
      <mesh position={[-W / 2 + 0.1, 0, front]}>
        <planeGeometry args={[0.1, h * 0.55]} />
        <meshBasicMaterial color={live ? accent : OFF} toneMapped={false} />
      </mesh>
      {kind === "core" && <RJ45Row count={12} x0={-0.4} y={0.03} z={front} pitch={0.072} lit={live ? 10 : 0} palette={palette} reducedMotion={reducedMotion} />}
      {kind === "core" && <RJ45Row count={12} x0={-0.4} y={-0.04} z={front} pitch={0.072} lit={live ? 7 : 0} palette={palette} reducedMotion={reducedMotion} />}
      {kind === "patch" && <RJ45Row count={14} x0={-0.45} y={0} z={front} pitch={0.068} palette={palette} reducedMotion={reducedMotion} />}
      {(kind === "router" || kind === "firewall") && (
        <>
          <RJ45Row count={4} x0={0.12} y={0} z={front} lit={live ? 3 : 0} palette={palette} reducedMotion={reducedMotion} />
          {/* SFP cages for fiber */}
          {[0, 1].map((i) => (
            <mesh key={i} position={[0.47 + i * 0.07, 0, front]}>
              <boxGeometry args={[0.055, 0.03, 0.01]} />
              <meshStandardMaterial {...M.steel} />
            </mesh>
          ))}
        </>
      )}
      {kind === "firewall" && (
        // A shield badge, so the firewall is easy to pick out.
        <mesh position={[-0.2, 0, front + 0.001]}>
          <circleGeometry args={[0.06, 6]} />
          <meshBasicMaterial color={live ? palette.signal : palette.danger} toneMapped={false} />
        </mesh>
      )}
      {kind === "modem" && (
        <>
          {["PWR", "DS", "US", "NET"].map((_, i) => (
            <Led key={i} position={[-0.15 + i * 0.1, 0, front + 0.002]} color={palette.ok} on={live} blink={i > 0} reducedMotion={reducedMotion} seed={i / 4} />
          ))}
          <mesh position={[0.4, 0, front]}>
            <circleGeometry args={[0.03, 16]} />
            <meshStandardMaterial {...M.steel} />
          </mesh>
        </>
      )}
      {kind === "server" && (
        <>
          {Array.from({ length: 6 }, (_, i) => (
            <mesh key={i} position={[-0.3 + i * 0.13, -0.02, front]}>
              <boxGeometry args={[0.11, 0.24, 0.01]} />
              <meshStandardMaterial color="#2C2F36" metalness={0.6} roughness={0.4} />
            </mesh>
          ))}
          {Array.from({ length: 6 }, (_, i) => (
            <Led key={i} position={[-0.3 + i * 0.13, 0.12, front + 0.006]} color={i % 3 === 2 ? accent : palette.ok} on={live} blink reducedMotion={reducedMotion} seed={i / 6} />
          ))}
        </>
      )}
      {(kind === "router" || kind === "firewall" || kind === "core") && (
        <Led position={[-W / 2 + 0.22, 0.05, front + 0.002]} color={live ? palette.ok : palette.danger} reducedMotion={reducedMotion} />
      )}
    </group>
  );
}

/** A floor-standing 19" cabinet frame. Units are placed by the scene. */
export function RackCabinet({ height = 2.3, accent }: { height?: number; accent: string }) {
  const W = 1.42;
  const D = 1.05;
  const posts: [number, number][] = [
    [-W / 2, -D / 2],
    [W / 2, -D / 2],
    [-W / 2, D / 2],
    [W / 2, D / 2],
  ];
  return (
    <group>
      {posts.map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, height / 2, z]}>
          <boxGeometry args={[0.06, height, 0.06]} />
          <meshStandardMaterial {...M.rackSteel} />
        </mesh>
      ))}
      {[0.03, height].map((y) => (
        <RoundedBox key={y} args={[W + 0.06, 0.06, D + 0.06]} radius={0.02} position={[0, y, 0]}>
          <meshStandardMaterial {...M.rackSteel} />
        </RoundedBox>
      ))}
      {/* Smoked glass sides */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (W / 2 + 0.005), height / 2, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[D, height - 0.06]} />
          <meshPhysicalMaterial color="#0E1116" transparent opacity={0.45} roughness={0.15} metalness={0.2} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
      ))}
      <mesh position={[0, height + 0.035, D / 2 + 0.035]}>
        <boxGeometry args={[W, 0.03, 0.01]} />
        <meshBasicMaterial color={accent} toneMapped={false} />
      </mesh>
    </group>
  );
}

/** The home router: wedge body, three antennas, status lights. */
export function HomeRouter({ live, palette, accent, reducedMotion }: { live: boolean; palette: ScenePalette; accent: string; reducedMotion: boolean }) {
  return (
    <group>
      <RoundedBox args={[1.1, 0.22, 0.7]} radius={0.06} position={[0, 0.11, 0]}>
        <meshStandardMaterial {...M.gloss} />
      </RoundedBox>
      <mesh position={[0, 0.222, 0.05]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.8, 0.04]} />
        <meshBasicMaterial color={live ? accent : OFF} toneMapped={false} />
      </mesh>
      {[-0.4, 0, 0.4].map((x) => (
        <RoundedBox key={x} args={[0.07, 0.7, 0.05]} radius={0.025} position={[x, 0.5, -0.32]} rotation={[0.12, 0, x * 0.35]}>
          <meshStandardMaterial {...M.gloss} />
        </RoundedBox>
      ))}
      {[0, 1, 2, 3, 4].map((i) => (
        <Led key={i} position={[-0.3 + i * 0.15, 0.12, 0.352]} color={palette.ok} on={live} blink={i > 1} reducedMotion={reducedMotion} seed={i / 5} />
      ))}
    </group>
  );
}

/** A standalone cable modem: a small upright tower. */
export function Modem({ live, palette, reducedMotion }: { live: boolean; palette: ScenePalette; reducedMotion: boolean }) {
  return (
    <group>
      <RoundedBox args={[0.32, 0.72, 0.6]} radius={0.05} position={[0, 0.36, 0]}>
        <meshStandardMaterial {...M.whitePlastic} />
      </RoundedBox>
      {[0, 1, 2, 3].map((i) => (
        <Led key={i} position={[0, 0.58 - i * 0.1, 0.302]} color={palette.ok} on={live} blink={i > 0} reducedMotion={reducedMotion} seed={i / 4} />
      ))}
    </group>
  );
}

/** A desk or shelf switch with eight ports, front facing +z. */
export function DeskSwitch({ live, lit, palette, accent, reducedMotion }: { live: boolean; lit: number; palette: ScenePalette; accent: string; reducedMotion: boolean }) {
  return (
    <group>
      {/* A small shelf, so it reads as mounted, not floating */}
      <mesh position={[0, -0.12, 0]}>
        <boxGeometry args={[1.0, 0.04, 0.5]} />
        <meshStandardMaterial {...M.darkMetal} />
      </mesh>
      {[-0.45, 0.45].map((x) => (
        <mesh key={x} position={[x, -0.2 - 0.06, 0]}>
          <boxGeometry args={[0.04, 0.32, 0.5]} />
          <meshStandardMaterial {...M.darkMetal} />
        </mesh>
      ))}
      <RoundedBox args={[0.9, 0.16, 0.42]} radius={0.02} position={[0, -0.02, 0]}>
        <meshStandardMaterial {...M.rackSteel} />
      </RoundedBox>
      <mesh position={[-0.36, -0.02, 0.212]}>
        <planeGeometry args={[0.08, 0.06]} />
        <meshBasicMaterial color={live ? accent : OFF} toneMapped={false} />
      </mesh>
      <RJ45Row count={8} x0={-0.22} y={-0.02} z={0.212} pitch={0.075} lit={live ? lit : 0} palette={palette} reducedMotion={reducedMotion} />
    </group>
  );
}

/** A ceiling access point: white disc on a short stem, with a light ring. */
export function AccessPoint({ live, palette }: { live: boolean; palette: ScenePalette }) {
  return (
    <group>
      {/* Ceiling tile it hangs from */}
      <mesh position={[0, 0.42, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.5, 1.5]} />
        <meshStandardMaterial color="#C8CBD0" transparent opacity={0.16} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0.22, 0]}>
        <cylinderGeometry args={[0.04, 0.04, 0.4, 10]} />
        <meshStandardMaterial {...M.steel} />
      </mesh>
      <mesh>
        <cylinderGeometry args={[0.45, 0.48, 0.1, 40]} />
        <meshStandardMaterial {...M.whitePlastic} />
      </mesh>
      <mesh position={[0, -0.052, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.16, 0.2, 40]} />
        <meshBasicMaterial color={live ? palette.signal : palette.danger} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

/** The provider's utility pedestal outside the building. */
export function UtilityBox({ live, palette }: { live: boolean; palette: ScenePalette }) {
  return (
    <group>
      <RoundedBox args={[0.6, 1.2, 0.45]} radius={0.04} position={[0, 0.6, 0]}>
        <meshStandardMaterial color="#4B5A4E" metalness={0.5} roughness={0.55} />
      </RoundedBox>
      {Array.from({ length: 5 }, (_, i) => (
        <mesh key={i} position={[0, 0.85 - i * 0.07, 0.227]}>
          <boxGeometry args={[0.36, 0.02, 0.005]} />
          <meshStandardMaterial color="#2E3630" />
        </mesh>
      ))}
      <Led position={[0.2, 1.05, 0.229]} color={live ? palette.ok : palette.danger} />
    </group>
  );
}

/** A freestanding server, for DNS, VPN and website servers out on the internet. */
export function ServerTower({ live, palette, accent, reducedMotion, units = 4 }: { live: boolean; palette: ScenePalette; accent: string; reducedMotion: boolean; units?: number }) {
  const h = units * 0.38 + 0.2;
  return (
    <group scale={0.72}>
      <RoundedBox args={[1.3, h, 1.05]} radius={0.04} position={[0, h / 2, 0]}>
        <meshStandardMaterial {...M.rackSteel} />
      </RoundedBox>
      {Array.from({ length: units }, (_, i) => (
        <group key={i} position={[0, 0.3 + i * 0.38, 0.08]}>
          <RackUnit kind="server" live={live} palette={palette} accent={accent} reducedMotion={reducedMotion} />
        </group>
      ))}
      <mesh position={[0, h + 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.1, 0.05]} />
        <meshBasicMaterial color={live ? accent : OFF} toneMapped={false} />
      </mesh>
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * Endpoints
 * ------------------------------------------------------------------------- */

export function Phone({ on, color, scale = 1 }: { on: boolean; color: string; scale?: number }) {
  return (
    <group scale={scale}>
      <RoundedBox args={[0.36, 0.74, 0.04]} radius={0.05}>
        <meshStandardMaterial {...M.gloss} />
      </RoundedBox>
      <Screen w={0.32} h={0.68} on={on} color={color} position={[0, 0, 0.021]} />
    </group>
  );
}

export function Tablet({ on, color }: { on: boolean; color: string }) {
  return (
    <group>
      <RoundedBox args={[0.7, 0.5, 0.035]} radius={0.04}>
        <meshStandardMaterial {...M.aluminum} />
      </RoundedBox>
      <Screen w={0.64} h={0.44} on={on} color={color} position={[0, 0, 0.019]} />
    </group>
  );
}

function Desk({ w = 1.1, d = 0.6, top = 0.5 }: { w?: number; d?: number; top?: number }) {
  return (
    <group>
      <RoundedBox args={[w, 0.05, d]} radius={0.015} position={[0, top, 0]}>
        <meshStandardMaterial {...M.wood} />
      </RoundedBox>
      {[
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ].map(([sx, sz]) => (
        <mesh key={`${sx}${sz}`} position={[sx * (w / 2 - 0.05), top / 2, sz * (d / 2 - 0.05)]}>
          <boxGeometry args={[0.04, top, 0.04]} />
          <meshStandardMaterial {...M.darkMetal} />
        </mesh>
      ))}
    </group>
  );
}

function FlatPanel({ w, h, on, color, y }: { w: number; h: number; on: boolean; color: string; y: number }) {
  return (
    <group position={[0, y, 0]}>
      <RoundedBox args={[w + 0.04, h + 0.04, 0.035]} radius={0.01}>
        <meshStandardMaterial {...M.blackPlastic} />
      </RoundedBox>
      <Screen w={w} h={h} on={on} color={color} position={[0, 0, 0.019]} />
    </group>
  );
}

export type EndpointKind =
  | "desk"
  | "register"
  | "terminal"
  | "printer"
  | "camera"
  | "display"
  | "scanner"
  | "phone"
  | "tablet"
  | "laptop"
  | "tv"
  | "console"
  | "speaker";

/**
 * One endpoint at about one unit across, sitting on the floor (or held, for
 * phones and tablets). `on` lights its screen; `color` is the screen's glow.
 */
export function Endpoint({ kind, on, color, palette }: { kind: EndpointKind; on: boolean; color: string; palette: ScenePalette }) {
  switch (kind) {
    case "desk":
      return (
        <group>
          <Desk />
          <FlatPanel w={0.6} h={0.34} on={on} color={color} y={0.78} />
          <mesh position={[0, 0.6, -0.02]}>
            <boxGeometry args={[0.05, 0.18, 0.05]} />
            <meshStandardMaterial {...M.darkMetal} />
          </mesh>
          <mesh position={[0, 0.535, 0.15]}>
            <boxGeometry args={[0.45, 0.02, 0.14]} />
            <meshStandardMaterial {...M.blackPlastic} />
          </mesh>
          {/* Tower under the desk */}
          <RoundedBox args={[0.2, 0.42, 0.42]} radius={0.02} position={[0.38, 0.21, -0.02]}>
            <meshStandardMaterial {...M.blackPlastic} />
          </RoundedBox>
          <Led position={[0.38, 0.38, 0.195]} color={on ? palette.ok : palette.danger} />
        </group>
      );
    case "register":
      return (
        <group>
          {/* Checkout counter */}
          <RoundedBox args={[1.0, 0.55, 0.55]} radius={0.03} position={[0, 0.275, 0]}>
            <meshStandardMaterial color="#3A3F47" roughness={0.6} />
          </RoundedBox>
          {/* Cash drawer and POS screen on a stand */}
          <RoundedBox args={[0.42, 0.1, 0.38]} radius={0.015} position={[-0.15, 0.6, 0]}>
            <meshStandardMaterial {...M.blackPlastic} />
          </RoundedBox>
          <mesh position={[-0.15, 0.72, -0.05]}>
            <boxGeometry args={[0.05, 0.14, 0.05]} />
            <meshStandardMaterial {...M.darkMetal} />
          </mesh>
          <group position={[-0.15, 0.86, -0.02]} rotation={[-0.35, 0, 0]}>
            <FlatPanel w={0.36} h={0.24} on={on} color={color} y={0} />
          </group>
          {/* Card reader */}
          <RoundedBox args={[0.12, 0.2, 0.06]} radius={0.02} position={[0.3, 0.66, 0.08]} rotation={[-0.4, 0, 0]}>
            <meshStandardMaterial {...M.blackPlastic} />
          </RoundedBox>
          <Screen w={0.09} h={0.06} on={on} color={color} position={[0.3, 0.7, 0.115]} rotation={[-0.4, 0, 0]} />
        </group>
      );
    case "terminal":
      return (
        <group>
          {/* Kiosk: pedestal with an angled touchscreen */}
          <RoundedBox args={[0.5, 0.9, 0.4]} radius={0.04} position={[0, 0.45, 0]}>
            <meshStandardMaterial {...M.whitePlastic} />
          </RoundedBox>
          <group position={[0, 1.02, 0.05]} rotation={[-0.5, 0, 0]}>
            <FlatPanel w={0.5} h={0.34} on={on} color={color} y={0} />
          </group>
          <mesh position={[0, 0.75, 0.205]}>
            <planeGeometry args={[0.3, 0.04]} />
            <meshBasicMaterial color={on ? color : OFF} toneMapped={false} />
          </mesh>
        </group>
      );
    case "printer":
      return (
        <group>
          <Desk w={0.9} d={0.55} />
          <RoundedBox args={[0.6, 0.28, 0.45]} radius={0.04} position={[0, 0.67, 0]}>
            <meshStandardMaterial {...M.whitePlastic} />
          </RoundedBox>
          <mesh position={[0, 0.7, 0.23]}>
            <planeGeometry args={[0.42, 0.03]} />
            <meshStandardMaterial color="#111" />
          </mesh>
          <Screen w={0.12} h={0.06} on={on} color={color} position={[0.18, 0.812, 0.12]} rotation={[-Math.PI / 2, 0, 0]} />
        </group>
      );
    case "camera":
      return (
        <group>
          {/* Wall-mounted dome camera on a post */}
          <mesh position={[0, 0.65, 0]}>
            <cylinderGeometry args={[0.035, 0.045, 1.3, 10]} />
            <meshStandardMaterial {...M.darkMetal} />
          </mesh>
          <mesh position={[0, 1.32, 0]}>
            <cylinderGeometry args={[0.2, 0.2, 0.06, 24]} />
            <meshStandardMaterial {...M.whitePlastic} />
          </mesh>
          <mesh position={[0, 1.28, 0]}>
            <sphereGeometry args={[0.16, 24, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
            <meshPhysicalMaterial color="#10141C" roughness={0.05} metalness={0.2} transparent opacity={0.85} clearcoat={1} />
          </mesh>
          <Led position={[0.14, 1.32, 0.12]} color={on ? palette.danger : OFF} />
        </group>
      );
    case "display":
      return (
        <group>
          <mesh position={[0, 0.45, 0]}>
            <boxGeometry args={[0.08, 0.9, 0.08]} />
            <meshStandardMaterial {...M.darkMetal} />
          </mesh>
          <mesh position={[0, 0.02, 0]}>
            <cylinderGeometry args={[0.3, 0.32, 0.04, 24]} />
            <meshStandardMaterial {...M.darkMetal} />
          </mesh>
          <FlatPanel w={1.05} h={0.6} on={on} color={color} y={1.15} />
        </group>
      );
    case "scanner":
      return (
        <group>
          {/* Scanner on a counter stand */}
          <RoundedBox args={[0.7, 0.5, 0.5]} radius={0.03} position={[0, 0.25, 0]}>
            <meshStandardMaterial color="#3A3F47" roughness={0.6} />
          </RoundedBox>
          <mesh position={[0, 0.62, 0]}>
            <cylinderGeometry args={[0.03, 0.03, 0.24, 8]} />
            <meshStandardMaterial {...M.darkMetal} />
          </mesh>
          <group position={[0, 0.78, 0.04]} rotation={[0.5, 0, 0]}>
            <RoundedBox args={[0.14, 0.12, 0.32]} radius={0.03}>
              <meshStandardMaterial {...M.blackPlastic} />
            </RoundedBox>
            <Screen w={0.1} h={0.08} on={on} color={palette.danger} position={[0, 0, 0.161]} />
          </group>
        </group>
      );
    case "tv":
      return (
        <group>
          {/* Media console with a TV on top */}
          <RoundedBox args={[1.4, 0.36, 0.42]} radius={0.02} position={[0, 0.18, 0]}>
            <meshStandardMaterial {...M.wood} />
          </RoundedBox>
          <mesh position={[0, 0.42, 0]}>
            <boxGeometry args={[0.4, 0.04, 0.2]} />
            <meshStandardMaterial {...M.darkMetal} />
          </mesh>
          <FlatPanel w={1.3} h={0.73} on={on} color={color} y={0.84} />
        </group>
      );
    case "console":
      return (
        <group>
          <RoundedBox args={[1.0, 0.36, 0.42]} radius={0.02} position={[0, 0.18, 0]}>
            <meshStandardMaterial {...M.wood} />
          </RoundedBox>
          {/* A game console standing upright, and a controller */}
          <RoundedBox args={[0.14, 0.5, 0.42]} radius={0.03} position={[-0.25, 0.61, 0]}>
            <meshStandardMaterial color="#ECECEA" roughness={0.35} />
          </RoundedBox>
          <mesh position={[-0.179, 0.61, 0]}>
            <boxGeometry args={[0.01, 0.4, 0.06]} />
            <meshBasicMaterial color={on ? color : OFF} toneMapped={false} />
          </mesh>
          <RoundedBox args={[0.3, 0.06, 0.18]} radius={0.03} position={[0.2, 0.39, 0.05]}>
            <meshStandardMaterial color="#1E1F23" roughness={0.5} />
          </RoundedBox>
        </group>
      );
    case "laptop":
      return (
        <group>
          <Desk />
          <RoundedBox args={[0.6, 0.03, 0.4]} radius={0.01} position={[0, 0.54, 0.05]}>
            <meshStandardMaterial {...M.aluminum} />
          </RoundedBox>
          <group position={[0, 0.555, -0.15]} rotation={[-0.28, 0, 0]}>
            <RoundedBox args={[0.6, 0.4, 0.02]} radius={0.01} position={[0, 0.2, 0]}>
              <meshStandardMaterial {...M.aluminum} />
            </RoundedBox>
            <Screen w={0.55} h={0.35} on={on} color={color} position={[0, 0.2, 0.011]} />
          </group>
        </group>
      );
    case "speaker":
      return (
        <group>
          <mesh position={[0, 0.2, 0]}>
            <cylinderGeometry args={[0.15, 0.16, 0.4, 28]} />
            <meshStandardMaterial color="#3A3C42" roughness={0.95} />
          </mesh>
          <mesh position={[0, 0.405, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.08, 0.12, 32]} />
            <meshBasicMaterial color={on ? color : OFF} toneMapped={false} />
          </mesh>
        </group>
      );
    case "phone":
      return <Phone on={on} color={color} />;
    case "tablet":
      return <Tablet on={on} color={color} />;
  }
}

/** A simple standing figure, for people in a scene. */
export function Person({ color, accent }: { color: string; accent?: string }) {
  return (
    <group>
      <mesh position={[0, 0.55, 0]}>
        <capsuleGeometry args={[0.2, 0.55, 8, 16]} />
        <meshStandardMaterial color={color} roughness={0.7} />
      </mesh>
      <mesh position={[0, 1.15, 0]}>
        <sphereGeometry args={[0.17, 24, 16]} />
        <meshStandardMaterial color={color} roughness={0.7} />
      </mesh>
      {accent && (
        // A laptop held open in front of them.
        <group position={[0, 0.72, 0.28]} rotation={[0.2, 0, 0]}>
          <mesh>
            <boxGeometry args={[0.44, 0.02, 0.3]} />
            <meshStandardMaterial {...M.aluminum} />
          </mesh>
          <group position={[0, 0.01, -0.14]} rotation={[-1.3, 0, 0]}>
            <mesh position={[0, 0.14, 0]}>
              <boxGeometry args={[0.44, 0.28, 0.015]} />
              <meshStandardMaterial {...M.aluminum} />
            </mesh>
            <Screen w={0.4} h={0.24} on color={accent} position={[0, 0.14, -0.009]} rotation={[0, Math.PI, 0]} />
          </group>
        </group>
      )}
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * Cables
 * ------------------------------------------------------------------------- */

/** A cable along a smooth path. When `cut`, it's drawn with a gap in the middle. */
export function CableTube({
  points,
  color,
  radius = 0.035,
  cut = false,
  glow = 0,
}: {
  points: THREE.Vector3[];
  color: string;
  radius?: number;
  cut?: boolean;
  glow?: number;
}) {
  const parts = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(points, false, "centripetal");
    if (!cut) return [new THREE.TubeGeometry(curve, 96, radius, 8, false)];
    const n = 60;
    const a = Array.from({ length: n + 1 }, (_, i) => curve.getPointAt((i / n) * 0.44));
    const b = Array.from({ length: n + 1 }, (_, i) => curve.getPointAt(0.56 + (i / n) * 0.44));
    return [a, b].map((p) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 48, radius, 8, false));
  }, [points, radius, cut]);
  useEffect(() => () => parts.forEach((g) => g.dispose()), [parts]);
  return (
    <>
      {parts.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshStandardMaterial color={color} roughness={0.5} metalness={0.05} emissive={glow ? color : "#000"} emissiveIntensity={glow} />
        </mesh>
      ))}
    </>
  );
}

/** Small lights travelling along a path, for live traffic. */
export function Packets({ curve, color, count, speed = 0.32, seed = 0, size = 0.065 }: { curve: THREE.Curve<THREE.Vector3>; color: string; count: number; speed?: number; seed?: number; size?: number }) {
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  // With less motion asked for, the packets sit still, spaced along the line.
  const still = useMemo(() => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches, []);
  useFrame(({ clock }) => {
    const t = (still ? 0 : clock.getElapsedTime() * speed) + seed;
    refs.current.forEach((m, i) => {
      if (m) m.position.copy(curve.getPointAt((t + i / count) % 1));
    });
  });
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <mesh key={i} ref={(el) => void (refs.current[i] = el)}>
          <sphereGeometry args={[size, 10, 10]} />
          <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
      ))}
    </>
  );
}

/** A stable 0..1 number from a string, for offsets without randomness. */
export function seedOf(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 9973;
  return h / 9973;
}

/* ----------------------------------------------------------------------------
 * Surfaces
 * ------------------------------------------------------------------------- */

/** A printed grid for a work mat, drawn once per color pair. */
function useMatPrint(base: string, line: string): THREE.CanvasTexture {
  const tex = useMemo(() => {
    const n = 512;
    const canvas = document.createElement("canvas");
    canvas.width = n;
    canvas.height = n;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, n, n);
      ctx.strokeStyle = line;
      for (let i = 0; i <= 16; i++) {
        ctx.globalAlpha = i % 4 === 0 ? 0.55 : 0.22;
        ctx.lineWidth = i % 4 === 0 ? 2 : 1;
        const p = (i / 16) * n;
        ctx.beginPath();
        ctx.moveTo(p, 0);
        ctx.lineTo(p, n);
        ctx.moveTo(0, p);
        ctx.lineTo(n, p);
        ctx.stroke();
      }
    }
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  }, [base, line]);
  useEffect(() => () => tex.dispose(), [tex]);
  return tex;
}

/**
 * A rubber anti-static work mat: a thin slab with soft corners and a printed
 * grid, the way a repair bench looks. Its top sits at y = 0.012.
 */
export function WorkMat({ size, position = [0, 0, 0], palette }: { size: [number, number]; position?: V3; palette: ScenePalette }) {
  const print = useMatPrint(palette.raised, palette.line);
  const map = useMemo(() => {
    const t = print.clone();
    t.repeat.set(size[0] / 2, size[1] / 2);
    t.needsUpdate = true;
    return t;
  }, [print, size]);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <group position={position}>
      <RoundedBox args={[size[0], 0.024, size[1]]} radius={0.01} smoothness={2} position={[0, 0, 0]}>
        <meshStandardMaterial color={palette.raised} roughness={0.85} />
      </RoundedBox>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0125, 0]}>
        <planeGeometry args={[size[0] - 0.08, size[1] - 0.08]} />
        <meshStandardMaterial map={map} roughness={0.82} />
      </mesh>
    </group>
  );
}

/**
 * A color pushed past normal brightness, for screens, caps and signals that
 * should glow. Brightness is set by luminance, not by multiplying the color,
 * so a red warning glows as much as a gold or green one at the same strength.
 * Around 1.6 and below reads as lit but doesn't bloom; the default blooms
 * gently. Use on materials with toneMapped={false}.
 */
export function glow(color: string, strength = 2.2): THREE.Color {
  const c = new THREE.Color(color);
  const lum = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
  const target = strength * 0.58;
  return c.multiplyScalar(Math.min(6, target / Math.max(lum, 0.04)));
}

/** Wood planks drawn in code: staggered boards with grain and a little tone variation. */
function usePlanks(tone: string): THREE.CanvasTexture {
  const tex = useMemo(() => {
    const w = 512;
    const h = 512;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      const base = new THREE.Color(tone);
      let seed = 11;
      const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      const rows = 8;
      const rowH = h / rows;
      for (let r = 0; r < rows; r++) {
        let x = -rand() * 200;
        while (x < w) {
          const len = 160 + rand() * 180;
          const c = base.clone().offsetHSL((rand() - 0.5) * 0.015, (rand() - 0.5) * 0.06, (rand() - 0.5) * 0.06);
          ctx.fillStyle = `#${c.getHexString()}`;
          ctx.fillRect(x, r * rowH, len, rowH);
          // Grain: thin darker streaks along the board.
          ctx.globalAlpha = 0.16;
          ctx.strokeStyle = "#000000";
          for (let g = 0; g < 6; g++) {
            const y = r * rowH + rand() * rowH;
            ctx.lineWidth = 0.6 + rand();
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.bezierCurveTo(x + len * 0.3, y + (rand() - 0.5) * 6, x + len * 0.7, y + (rand() - 0.5) * 6, x + len, y);
            ctx.stroke();
          }
          ctx.globalAlpha = 0.5;
          ctx.fillStyle = "#000000";
          ctx.fillRect(x, r * rowH, 2, rowH);
          ctx.globalAlpha = 1;
          x += len;
        }
        ctx.globalAlpha = 0.55;
        ctx.fillStyle = "#000000";
        ctx.fillRect(0, r * rowH, w, 1.5);
        ctx.globalAlpha = 1;
      }
    }
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  }, [tone]);
  useEffect(() => () => tex.dispose(), [tex]);
  return tex;
}

/**
 * A plank floor laid on top of a slab whose top is at `y`. Boards run along x;
 * `boardsAcross` sets how many boards span the depth.
 */
export function PlankFloor({
  size,
  position,
  tone = "#6B4A33",
  boardsAcross = 14,
}: {
  size: [number, number];
  position: V3;
  tone?: string;
  boardsAcross?: number;
}) {
  const planks = usePlanks(tone);
  const map = useMemo(() => {
    const t = planks.clone();
    const rep = boardsAcross / 8;
    t.repeat.set((size[0] / size[1]) * rep, rep);
    t.needsUpdate = true;
    return t;
  }, [planks, size, boardsAcross]);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={position}>
      <planeGeometry args={size} />
      <meshStandardMaterial map={map} roughness={0.5} metalness={0} />
    </mesh>
  );
}

/**
 * A full-height room wall that gets out of the way: when the camera is on its
 * outside, it fades to a faint ghost (and stops casting shadows), so a room
 * can have real walls and still be seen into from any side, like a cutaway.
 * `size` is [width, height, thickness]; the wall stands on y = 0 at
 * `position`, and its outside faces local +Z (pass `outside: "back"` to flip).
 * Children (a window, a TV, a shelf) are mounted on its inside face and fade
 * with it.
 */
export function CutawayWall({
  size,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  color = "#D8D3C8",
  outside = "front",
  faded = 0.12,
  children,
}: {
  size: [number, number, number];
  position?: V3;
  rotation?: V3;
  color?: string;
  outside?: "front" | "back";
  /** Opacity when the camera is outside it. */
  faded?: number;
  children?: React.ReactNode;
}) {
  const [w, h, t] = size;
  const group = useRef<THREE.Group>(null);
  const mats = useRef<THREE.Material[]>([]);
  const level = useRef(1);
  // Scratch vectors, reused every frame.
  const scratch = useRef({ normal: new THREE.Vector3(), toCam: new THREE.Vector3(), center: new THREE.Vector3(), quat: new THREE.Quaternion() });
  useFrame(({ camera }, delta) => {
    const g = group.current;
    if (!g) return;
    const { normal, toCam, center, quat } = scratch.current;
    normal.set(0, 0, outside === "front" ? 1 : -1).applyQuaternion(g.getWorldQuaternion(quat));
    g.getWorldPosition(center);
    center.y += h / 2;
    toCam.copy(camera.position).sub(center);
    const outsideNow = normal.dot(toCam) > 0;
    const target = outsideNow ? faded : 1;
    const next = THREE.MathUtils.damp(level.current, target, 8, delta);
    if (Math.abs(next - level.current) < 0.001 && next === target) return;
    level.current = Math.abs(next - target) < 0.005 ? target : next;
    if (!mats.current.length) {
      g.traverse((o) => {
        const m = (o as THREE.Mesh).material;
        if (m) mats.current.push(...(Array.isArray(m) ? m : [m]));
      });
    }
    const solid = level.current > 0.98;
    for (const m of mats.current) {
      m.transparent = !solid;
      m.opacity = level.current;
      m.depthWrite = solid;
    }
    g.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) o.castShadow = level.current > 0.6;
    });
  });
  return (
    <group ref={group} position={position} rotation={rotation}>
      <mesh position={[0, h / 2, 0]} receiveShadow castShadow>
        <boxGeometry args={[w, h, t]} />
        <meshStandardMaterial color={color} roughness={0.92} metalness={0} />
      </mesh>
      {/* Skirting along the inside foot of the wall. */}
      <mesh position={[0, 0.06, (outside === "front" ? -1 : 1) * (t / 2 + 0.01)]}>
        <boxGeometry args={[w, 0.12, 0.02]} />
        <meshStandardMaterial color="#F2F0EA" roughness={0.8} metalness={0} />
      </mesh>
      <group position={[0, 0, (outside === "front" ? -1 : 1) * (t / 2)]}>{children}</group>
    </group>
  );
}
