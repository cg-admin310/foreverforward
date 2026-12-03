"use client";

// The speed lab in 3D: the internet on the left, your line to the house as two
// lanes (download in, upload out) whose thickness follows the plan, the
// router with a delay meter beside it, and the household's devices fed from
// the router. Traffic flows as light; anything that isn't getting enough turns
// the danger color and stutters. When a big transfer fills a lane, packets
// bunch up at the router and the delay meter climbs: that's lag.
//
// Tap a device to start or stop it. Tap a lane to switch plans.

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { Grid } from "@react-three/drei";
import * as THREE from "three";
import { Pill3D, Stage3D, type SceneLabel, StageFloor } from "../stage-3d";
import { HomeRouter, InternetGlobe, OFF, glow, type V3 } from "../kit";
import { laneColors } from "./color";
import { COPY } from "./copy";
import { Gadget } from "./devices";
import {
  ACTIVITIES,
  CONGESTED_PING,
  mbps,
  needsText,
  nextPlan,
  pingText,
  type Activity,
  type ActivityId,
} from "./model";
import type { SpeedViewProps } from "./index";

type Lane = "down" | "up";

const GLOBE: V3 = [-7.4, 1.4, 0];
const ROUTER: V3 = [-1.6, 0, 0];
const ROUTER_SCALE = 1.35;
const METER: V3 = [-1.95, 0, 1.35];
const LANE_START = -6.0;
const LANE_END = -2.4;
const LANE_Y = 0.7;
const LANE_Z: Record<Lane, number> = { down: -0.55, up: 0.55 };

// Two rows of three. Back-row labels sit above their device, front-row
// labels in front of theirs, so no label ever covers another device.
const SPOTS: Record<ActivityId, V3> = {
  game: [1.8, 0, -1.9],
  show: [4.7, 0, -1.9],
  match: [7.6, 0, -1.9],
  post: [1.8, 0, 1.9],
  live: [4.7, 0, 1.9],
  call: [7.6, 0, 1.9],
};
const labelAt = (p: V3): V3 => (p[2] < 0 ? [p[0], 2.3, p[2]] : [p[0], 0.05, p[2] + 1.45]);

const laneRadius = (cap: number) => 0.08 + 0.13 * Math.log10(cap);

/** A drag to turn the camera isn't a tap. */
const isTap = (e: ThreeEvent<MouseEvent>) => e.delta <= 6;

function setCursor(on: boolean) {
  document.body.style.cursor = on ? "pointer" : "";
}

export default function Speed3D({ plan, active, result, palette, brand, reducedMotion, onToggle, onCyclePlan }: SpeedViewProps) {
  const lanes = useMemo(() => laneColors(palette), [palette]);
  const [hoverDevice, setHoverDevice] = useState<ActivityId | null>(null);
  const [hoverLane, setHoverLane] = useState<Lane | null>(null);
  const full = result.full;
  const next = nextPlan(plan.id);

  useEffect(() => () => setCursor(false), []);

  const laneLabel = (dir: Lane): SceneLabel => {
    const cap = dir === "down" ? plan.down : plan.up;
    const r = laneRadius(cap);
    const y = dir === "down" ? LANE_Y + r + 0.35 : LANE_Y - r - 0.35;
    return {
      id: `lane-${dir}`,
      position: [(LANE_START + LANE_END) / 2, y, LANE_Z[dir] + (dir === "up" ? 0.3 : 0)],
      content: (
        <span className="flex flex-col items-center gap-0.5">
          <Pill3D color={lanes[dir]} border={hoverLane === dir ? lanes[dir] : undefined} size={10}>
            {dir === "down" ? COPY.scene3d.download(mbps(cap)) : COPY.scene3d.upload(mbps(cap))}
          </Pill3D>
          {hoverLane === dir && (
            <Pill3D color={palette.text} size={10}>
              {COPY.scene3d.nextPlan(next.name)}
            </Pill3D>
          )}
        </span>
      ),
    };
  };

  const labels: SceneLabel[] = [
    {
      id: "globe",
      position: [GLOBE[0], GLOBE[1] + 1.7, GLOBE[2]],
      content: <Pill3D color={palette.text}>{COPY.scene3d.internet}</Pill3D>,
    },
    {
      id: "router",
      position: [ROUTER[0], 1.9, ROUTER[2]],
      content: (
        <span className="flex flex-col items-center gap-0.5">
          <Pill3D color={palette.text}>{COPY.scene3d.router}</Pill3D>
          {result.priority && (
            <Pill3D color={palette.ok} border={palette.ok} size={10}>
              {COPY.scene3d.priority}
            </Pill3D>
          )}
        </span>
      ),
    },
    {
      id: "meter",
      position: [METER[0], 1.35, METER[2]],
      content: (
        <span className="tabular-nums">
          <Pill3D color={result.congested ? palette.danger : palette.ok} border={result.congested ? palette.danger : undefined}>
            {COPY.scene3d.delay(result.pingMs)}
          </Pill3D>
        </span>
      ),
    },
    laneLabel("down"),
    laneLabel("up"),
    ...ACTIVITIES.map((a): SceneLabel => {
      const o = result.outcomes[a.id];
      const on = active.includes(a.id);
      const color = !o ? palette.muted : o.ok ? a.color : palette.danger;
      return {
        id: `act-${a.id}`,
        position: labelAt(SPOTS[a.id]),
        content:
          hoverDevice === a.id ? (
            <DeviceCard activity={a} on={on} status={o?.status ?? COPY.status.off} ok={o?.ok ?? true} color={color} palette={palette} />
          ) : (
            <span className="block text-center">
              <Pill3D color={o ? a.color : palette.muted} border={o ? a.color : undefined}>
                {a.short}
              </Pill3D>
              {o && (
                <span
                  className="mt-0.5 block whitespace-nowrap rounded px-1.5 py-0.5 text-[10px] font-semibold"
                  style={{ background: "rgba(0,0,0,0.66)", color: o.ok ? palette.ok : palette.danger }}
                >
                  {o.status}
                </span>
              )}
            </span>
          ),
      };
    }),
  ];

  return (
    <Stage3D
      palette={palette}
      label={COPY.scene3d.aria(mbps(plan.down), mbps(plan.up))}
      camera={[0.6, 10.5, 13.5]}
      target={[0.2, 0.2, 0.2]}
      fov={38}
      minDistance={8}
      maxDistance={24}
      labels={labels}
      shadow={{ y: 0, size: 26, opacity: 0.5 }}
    >
      <StageFloor radius={12} color={palette.panel} y={0} />
      <Grid
        position={[0, 0.005, 0]}
        args={[24, 24]}
        cellSize={1}
        cellThickness={0.6}
        cellColor={palette.line}
        sectionSize={4}
        sectionThickness={1}
        sectionColor={palette.line}
        fadeDistance={13}
        fadeStrength={1.6}
        followCamera={false}
      />

      <group position={GLOBE}>
        <InternetGlobe radius={1.3} palette={palette} reducedMotion={reducedMotion} />
      </group>

      {(["down", "up"] as const).map((dir) => (
        <LanePipe
          key={dir}
          dir={dir}
          cap={dir === "down" ? plan.down : plan.up}
          used={dir === "down" ? result.usedDown : result.usedUp}
          full={full[dir]}
          color={lanes[dir]}
          hovered={hoverLane === dir}
          active={active}
          result={result}
          reducedMotion={reducedMotion}
          onHover={(on) => {
            setHoverLane((h) => (on ? dir : h === dir ? null : h));
            setCursor(on);
          }}
          onTap={onCyclePlan}
        />
      ))}

      <group position={ROUTER} scale={ROUTER_SCALE}>
        <HomeRouter live palette={palette} accent={brand.primary} reducedMotion={reducedMotion} />
      </group>
      <CongestionGlow congested={result.congested} palette={palette} reducedMotion={reducedMotion} />
      <DelayMeter pingMs={result.pingMs} congested={result.congested} palette={palette} reducedMotion={reducedMotion} />

      {ACTIVITIES.map((a) => {
        const o = result.outcomes[a.id];
        return (
          <DeviceStation
            key={a.id}
            activity={a}
            on={active.includes(a.id)}
            ok={o?.ok ?? true}
            rate={(o?.down ?? 0) + (o?.up ?? 0)}
            hovered={hoverDevice === a.id}
            palette={palette}
            reducedMotion={reducedMotion}
            onToggle={() => onToggle(a.id)}
            onHover={(on) => {
              setHoverDevice((h) => (on ? a.id : h === a.id ? null : h));
              setCursor(on);
            }}
          />
        );
      })}
    </Stage3D>
  );
}

/** The hover card: what an activity needs, and whether delay matters to it. */
function DeviceCard({
  activity,
  on,
  status,
  ok,
  color,
  palette,
}: {
  activity: Activity;
  on: boolean;
  status: string;
  ok: boolean;
  color: string;
  palette: SpeedViewProps["palette"];
}) {
  return (
    <span
      className="block w-[184px] rounded-lg px-2.5 py-2 text-left leading-snug"
      style={{ background: "rgba(0,0,0,0.8)", border: `1px solid ${color}` }}
    >
      <span className="block text-[12px] font-semibold" style={{ color: on ? activity.color : palette.text }}>
        {activity.short}
      </span>
      <span className="block text-[10.5px] font-semibold" style={{ color: !on ? palette.muted : ok ? palette.ok : palette.danger }}>
        {status}
      </span>
      <span className="mt-1 block text-[10.5px]" style={{ color: palette.text }}>
        {needsText(activity)}
      </span>
      <span className="block text-[10.5px]" style={{ color: palette.muted }}>
        {pingText(activity)}
      </span>
      <span className="mt-1 block text-[10px]" style={{ color: palette.muted }}>
        {on ? COPY.needs.tapStop : COPY.needs.tapStart}
      </span>
    </span>
  );
}

/* ----------------------------------------------------------------------------
 * The line to the house
 * ------------------------------------------------------------------------- */

/** One direction of the line. Thickness follows the plan; light fills it as it gets used. */
function LanePipe({
  dir,
  cap,
  used,
  full,
  color,
  hovered,
  active,
  result,
  reducedMotion,
  onHover,
  onTap,
}: {
  dir: Lane;
  cap: number;
  used: number;
  /** A bulk transfer fills it, so packets queue at the router. */
  full: boolean;
  color: string;
  hovered: boolean;
  active: ActivityId[];
  result: SpeedViewProps["result"];
  reducedMotion: boolean;
  onHover: (on: boolean) => void;
  onTap: () => void;
}) {
  const N = 160;
  const r = laneRadius(cap);
  const z = LANE_Z[dir];
  const len = LANE_END - LANE_START;
  const mesh = useRef<THREE.InstancedMesh>(null);
  const tmp = useMemo(() => new THREE.Object3D(), []);
  const fill = Math.min(1, used / cap);
  // Which activity each particle belongs to, in proportion to its share.
  const owners = useMemo(() => {
    const acts = ACTIVITIES.filter((a) => active.includes(a.id) && (result.outcomes[a.id]?.[dir] ?? 0) > 0);
    const total = acts.reduce((s, a) => s + (result.outcomes[a.id]?.[dir] ?? 0), 0);
    const out: (Activity | null)[] = [];
    const lit = Math.round(N * fill);
    let i = 0;
    for (const a of acts) {
      const n = Math.round((lit * (result.outcomes[a.id]?.[dir] ?? 0)) / (total || 1));
      for (let k = 0; k < n && i < N; k++) out[i++] = a;
    }
    while (i < N) out[i++] = null;
    // Spread each activity along the lane instead of in blocks.
    return out.map((_, j) => out[(j * 37) % N]);
  }, [active, result, dir, fill]);
  const seeds = useMemo(() => Array.from({ length: N }, (_, i) => [((i * 0.6180339) % 1) * Math.PI * 2, ((i * 0.41421) % 1) * 0.8]), []);

  useEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const c = new THREE.Color();
    owners.forEach((a, i) => {
      c.set(a ? a.color : "#000000");
      m.setColorAt(i, c);
    });
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [owners]);

  useFrame(({ clock }) => {
    const m = mesh.current;
    if (!m) return;
    const t = reducedMotion ? 0 : clock.getElapsedTime();
    // A full lane moves slower, and its packets bunch up at the router end.
    const speed = full ? 0.12 : 0.22;
    for (let i = 0; i < N; i++) {
      const owner = owners[i];
      if (!owner) {
        tmp.scale.setScalar(0);
      } else {
        const p = (i / N + t * speed) % 1;
        // Distance from the internet end, 0..1.
        let u: number;
        if (dir === "down") u = full ? 1 - (1 - p) * (1 - p) : p;
        else u = 1 - (full ? p * p : p);
        const [ang, rad] = seeds[i];
        tmp.position.set(LANE_START + u * len, LANE_Y + Math.sin(ang) * r * rad, z + Math.cos(ang) * r * rad);
        tmp.scale.setScalar(Math.max(0.6, r * 0.9));
      }
      tmp.updateMatrix();
      m.setMatrixAt(i, tmp.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <mesh position={[(LANE_START + LANE_END) / 2, LANE_Y, z]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[r, r, len, 32, 1, true]} />
        <meshStandardMaterial color={color} transparent opacity={hovered ? 0.3 : 0.16} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      {[0, 0.25, 0.5, 0.75, 1].map((f) => (
        <mesh key={f} position={[LANE_START + f * len, LANE_Y, z]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[r, hovered ? 0.02 : 0.012, 6, 40]} />
          <meshBasicMaterial color={hovered ? glow(color, 1.4) : color} transparent opacity={hovered ? 1 : 0.5} toneMapped={false} />
        </mesh>
      ))}
      <instancedMesh ref={mesh} args={[undefined, undefined, N]}>
        <sphereGeometry args={[0.06, 8, 8]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      {/* Tap target, a little fatter than the lane so a fingertip can find it */}
      <mesh
        position={[(LANE_START + LANE_END) / 2, LANE_Y, z]}
        rotation={[0, 0, Math.PI / 2]}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          if (!isTap(e)) return;
          e.stopPropagation();
          onTap();
        }}
        onPointerOver={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          onHover(true);
        }}
        onPointerOut={() => onHover(false)}
      >
        <cylinderGeometry args={[r + 0.28, r + 0.28, len, 12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * Congestion: why the match lags
 * ------------------------------------------------------------------------- */

const SEGMENTS = 8;

/** A stand-up meter beside the router. It climbs with the delay. */
function DelayMeter({
  pingMs,
  congested,
  palette,
  reducedMotion,
}: {
  pingMs: number;
  congested: boolean;
  palette: SpeedViewProps["palette"];
  reducedMotion: boolean;
}) {
  const mats = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const level = useRef(0);
  const colors = useMemo(
    () => ({ ok: glow(palette.ok, 1.5), bad: glow(palette.danger, 1.7), off: new THREE.Color(OFF) }),
    [palette.ok, palette.danger]
  );
  // Full scale is a little past the congested delay.
  const target = Math.min(1, pingMs / (CONGESTED_PING * 1.12));
  useFrame((_, delta) => {
    level.current = reducedMotion ? target : level.current + (target - level.current) * (1 - Math.exp(-delta * 4));
    const lit = level.current * SEGMENTS;
    mats.current.forEach((m, i) => {
      if (!m) return;
      m.color.copy(i < lit - 0.05 ? (congested ? colors.bad : colors.ok) : colors.off);
    });
  });
  return (
    <group position={METER}>
      <mesh position={[0, 0.02, 0]}>
        <boxGeometry args={[0.46, 0.04, 0.32]} />
        <meshStandardMaterial color="#2A2C31" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.56, 0]}>
        <boxGeometry args={[0.3, 1.04, 0.14]} />
        <meshStandardMaterial color="#141518" metalness={0.4} roughness={0.5} />
      </mesh>
      {Array.from({ length: SEGMENTS }, (_, i) => (
        <mesh key={i} position={[0, 0.12 + i * 0.118, 0.071]}>
          <planeGeometry args={[0.22, 0.09]} />
          <meshBasicMaterial ref={(m) => void (mats.current[i] = m)} color={OFF} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

/** A glow on the floor around the router: calm when the line is clear, the danger color when packets are queuing. */
function CongestionGlow({
  congested,
  palette,
  reducedMotion,
}: {
  congested: boolean;
  palette: SpeedViewProps["palette"];
  reducedMotion: boolean;
}) {
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(({ clock }) => {
    const m = mat.current;
    if (!m) return;
    m.opacity = congested && !reducedMotion ? 0.45 + 0.3 * Math.sin(clock.getElapsedTime() * 4) : congested ? 0.6 : 0.28;
  });
  return (
    <mesh position={[ROUTER[0], 0.012, ROUTER[2]]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[1.0, 1.12, 64]} />
      <meshBasicMaterial ref={mat} color={congested ? glow(palette.danger, 1.3) : palette.ok} transparent opacity={0.28} toneMapped={false} />
    </mesh>
  );
}

/* ----------------------------------------------------------------------------
 * Devices
 * ------------------------------------------------------------------------- */

const DOTS = 8;

function DeviceStation({
  activity,
  on,
  ok,
  rate,
  hovered,
  palette,
  reducedMotion,
  onToggle,
  onHover,
}: {
  activity: Activity;
  on: boolean;
  ok: boolean;
  rate: number;
  hovered: boolean;
  palette: SpeedViewProps["palette"];
  reducedMotion: boolean;
  onToggle: () => void;
  onHover: (on: boolean) => void;
}) {
  const pos = SPOTS[activity.id];
  const curve = useMemo(() => {
    const a = new THREE.Vector3(ROUTER[0] + 0.8, 0.25, ROUTER[2]);
    const b = new THREE.Vector3(pos[0] - 0.9, 0.25, pos[2]);
    const midX = (a.x + b.x) / 2 - 1;
    return new THREE.CatmullRomCurve3([a, new THREE.Vector3(midX, 0.25, b.z * 0.55), b]);
  }, [pos]);
  const tube = useMemo(() => new THREE.TubeGeometry(curve, 48, 0.025, 6, false), [curve]);
  useEffect(() => () => tube.dispose(), [tube]);
  const dots = useRef<THREE.InstancedMesh>(null);
  const tmp = useMemo(() => new THREE.Object3D(), []);
  const color = !on ? palette.line : ok ? activity.color : palette.danger;
  const lit = on ? (ok ? activity.color : palette.danger) : null;
  // More traffic, faster light. Starved activities stutter.
  const speed = on ? 0.15 + Math.min(0.8, Math.log10(1 + rate) * 0.22) : 0;
  const inward = activity.down > 0;
  useFrame(({ clock }) => {
    const m = dots.current;
    if (!m) return;
    m.visible = on;
    if (!on) return;
    const t = clock.getElapsedTime();
    for (let i = 0; i < DOTS; i++) {
      let u = reducedMotion ? i / DOTS : (t * speed + i / DOTS) % 1;
      if (!ok && !reducedMotion) u = Math.floor(u * 5) / 5 + (Math.sin(t * 3 + i) > 0.6 ? 0.02 : 0);
      curve.getPoint(Math.min(1, inward ? u : 1 - u), tmp.position);
      tmp.updateMatrix();
      m.setMatrixAt(i, tmp.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <mesh geometry={tube}>
        <meshStandardMaterial color={color} emissive={on ? color : "#000"} emissiveIntensity={on ? 0.4 : 0} transparent opacity={on ? 0.8 : 0.35} />
      </mesh>
      <instancedMesh ref={dots} args={[undefined, undefined, DOTS]} frustumCulled={false}>
        <sphereGeometry args={[0.07, 10, 10]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </instancedMesh>
      <group
        position={pos}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          if (!isTap(e)) return;
          e.stopPropagation();
          onToggle();
        }}
        onPointerOver={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          onHover(true);
        }}
        onPointerOut={() => onHover(false)}
      >
        {/* Pedestal, with a ring that's lit while the activity runs */}
        <mesh position={[0, 0.06, 0]}>
          <cylinderGeometry args={[1.0, 1.08, 0.12, 48]} />
          <meshStandardMaterial color={palette.raised} roughness={0.5} metalness={0.2} />
        </mesh>
        <mesh position={[0, 0.125, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.92, 1.0, 64]} />
          <meshBasicMaterial color={lit ? glow(lit, 1.3) : color} toneMapped={false} transparent opacity={on ? 1 : 0.4} />
        </mesh>
        {hovered && (
          <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[1.14, 1.2, 64]} />
            <meshBasicMaterial color={palette.text} toneMapped={false} transparent opacity={0.85} />
          </mesh>
        )}
        <group position={[0, 0.12, 0]}>
          <Gadget kind={activity.device} lit={lit} ok={ok} rate={rate} reducedMotion={reducedMotion} />
        </group>
        {/* An invisible hit area bigger than the device, so it's easy to tap */}
        <mesh position={[0, 0.8, 0]}>
          <boxGeometry args={[2, 1.7, 2]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
}
