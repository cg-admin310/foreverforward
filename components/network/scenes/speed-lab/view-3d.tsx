"use client";

// The speed lab in 3D: a cutaway of a home. The internet line comes from the
// provider's box by the sidewalk, across the lawn as two lanes (download in,
// upload out) whose thickness follows the plan, through the wall and into the
// router on the living-room sideboard, with a delay meter beside it. From the
// router, cables run along the floor to the TV, the desk (the work call for
// adults, the streaming desk for teens) and the gaming corner. Traffic flows
// as light; anything that isn't getting enough turns the danger color and
// stutters. When a big transfer fills a lane, the line from the street glows
// full, packets bunch up at the router and the delay meter climbs: that's lag.
//
// Tap a device to start or stop it. Tap a lane to switch plans.

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { Pill3D, Stage3D, type SceneLabel, StageFloor } from "../stage-3d";
import { HomeRouter, Modem, OFF, glow, type V3 } from "../kit";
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
  type Audience,
} from "./model";
import {
  FLOOR_Y,
  GROUND,
  House,
  IN,
  LANE_END,
  LANE_START,
  LANE_Y,
  METER,
  MODEM,
  Monitor,
  PEDESTAL,
  POST_X,
  ROUTER,
  routerOut,
  ROUTES,
  SURFACE,
  TOP,
  ZL,
} from "./room";
import type { SpeedViewProps } from "./index";

type Lane = "down" | "up";

const LANE_Z: Record<Lane, number> = { down: ZL - 0.16, up: ZL + 0.16 };

/** In meters: a 10 Mbps lane is a thin conduit, a 1 Gbps one about twice as thick. */
const laneRadius = (cap: number) => 0.02 + 0.035 * Math.log10(cap);

/* ----------------------------------------------------------------------------
 * Where each device lives in the house
 * ------------------------------------------------------------------------- */

interface Spot {
  /** Where it stands: on its furniture's top, or on the floor. */
  pos: V3;
  /** Turn about y; the device's front is +z. */
  rot: number;
  /** The devices are modeled about 1.5 units across; this brings each to real size. */
  scale: number;
  /** How tall it stands, in meters, for its label. */
  height: number;
  /** Tap area: width, height, depth, in meters. */
  hit: V3;
  /** Radius of the ring under it that lights while it runs. */
  ring: number;
  /** Which run the cable from the router takes, and where it plugs in. */
  route: keyof typeof ROUTES;
  plug: V3;
}

const TV: Spot = {
  pos: [-1.3, SURFACE.tv, -1.62],
  rot: 0,
  scale: 0.75,
  height: 1.05,
  hit: [1.3, 1.1, 0.4],
  ring: 0.2,
  route: "tv",
  plug: [-1.58, SURFACE.tv + 0.012, -1.55],
};
const CONSOLE: Spot = {
  pos: [3.45, SURFACE.gaming, -1.55],
  rot: 0,
  scale: 0.36,
  height: 0.42,
  hit: [0.42, 0.5, 0.45],
  ring: 0.18,
  route: "gaming",
  plug: [3.3, SURFACE.gaming + 0.012, -1.42],
};
const HEADSET: Spot = {
  pos: [2.48, SURFACE.gaming, -1.48],
  rot: 0,
  scale: 0.32,
  height: 0.32,
  hit: [0.36, 0.42, 0.36],
  ring: 0.14,
  route: "gaming",
  plug: [2.4, SURFACE.gaming + 0.012, -1.38],
};

/**
 * Both audiences share the house. The desk is the difference: adults see a
 * work laptop on a call there; teens see a streaming desk (camera and ring
 * light, phone on a stand), with the call on a laptop on the coffee table.
 */
const SPOTS: Record<Audience, Record<ActivityId, Spot>> = {
  adult: {
    show: TV,
    game: CONSOLE,
    match: HEADSET,
    call: {
      pos: [1.1, SURFACE.desk, -1.52],
      rot: 0,
      scale: 0.33,
      height: 0.3,
      hit: [0.5, 0.4, 0.42],
      ring: 0.22,
      route: "desk",
      plug: [0.88, SURFACE.desk + 0.012, -1.42],
    },
    post: {
      pos: [-0.92, SURFACE.coffee, -0.1],
      rot: 0,
      scale: 0.24,
      height: 0.24,
      hit: [0.32, 0.36, 0.32],
      ring: 0.12,
      route: "coffee",
      plug: [-1.02, SURFACE.coffee + 0.012, -0.06],
    },
    // Someone going live from the gaming room, aimed at the gaming chair.
    live: {
      pos: [2.6, 0, 0.55],
      rot: 2.85,
      scale: 0.9,
      height: 1.55,
      hit: [0.8, 1.6, 0.8],
      ring: 0.42,
      route: "gamingFloor",
      plug: [2.55, FLOOR_Y, 0.4],
    },
  },
  teen: {
    show: TV,
    game: CONSOLE,
    match: HEADSET,
    call: {
      pos: [-1.3, SURFACE.coffee, -0.14],
      rot: 0,
      scale: 0.3,
      height: 0.28,
      hit: [0.48, 0.38, 0.4],
      ring: 0.2,
      route: "coffee",
      plug: [-1.5, SURFACE.coffee + 0.012, -0.1],
    },
    post: {
      pos: [0.7, SURFACE.desk, -1.42],
      rot: 0,
      scale: 0.24,
      height: 0.24,
      hit: [0.3, 0.36, 0.3],
      ring: 0.12,
      route: "desk",
      plug: [0.62, SURFACE.desk + 0.012, -1.32],
    },
    // A desk tripod and ring light, aimed at the desk chair.
    live: {
      pos: [1.15, SURFACE.desk, -1.46],
      rot: 0,
      scale: 0.55,
      height: 0.9,
      hit: [0.44, 0.95, 0.5],
      ring: 0.22,
      route: "desk",
      plug: [1.0, SURFACE.desk + 0.012, -1.36],
    },
  },
};

const labelAt = (s: Spot): V3 => [s.pos[0], s.pos[1] + s.height + 0.18, s.pos[2]];

/**
 * A phone-width stage: too small for every label at once, so only the
 * router, the internet, the delay and the devices that are running (or
 * hovered) get one, in that order of priority.
 */
const NARROW = "(max-width: 639px)";
function useNarrow(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mq = window.matchMedia(NARROW);
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    },
    () => window.matchMedia(NARROW).matches,
    () => false
  );
}

/** A drag to turn the camera isn't a tap. */
const isTap = (e: ThreeEvent<MouseEvent>) => e.delta <= 6;

function setCursor(on: boolean) {
  document.body.style.cursor = on ? "pointer" : "";
}

export default function Speed3D({ plan, active, result, audience, palette, brand, reducedMotion, onToggle, onCyclePlan, pointAt }: SpeedViewProps) {
  const lanes = useMemo(() => laneColors(palette), [palette]);
  const [hoverDevice, setHoverDevice] = useState<ActivityId | null>(null);
  const [hoverLane, setHoverLane] = useState<Lane | null>(null);
  // The device last tapped: its card (what it needs) stays up, so a phone, with no hover, sees it too.
  const [picked, setPicked] = useState<ActivityId | null>(null);
  const carded = hoverDevice ?? picked;
  const full = result.full;
  const next = nextPlan(plan.id);
  const spots = SPOTS[audience];
  const match = result.outcomes.match;
  const narrow = useNarrow();
  // Only on a narrow stage: which labels keep their spot first. Desktop keeps list order.
  const rank = (n: number) => (narrow ? n : undefined);

  useEffect(() => () => setCursor(false), []);

  const laneLabel = (dir: Lane): SceneLabel => {
    const cap = dir === "down" ? plan.down : plan.up;
    const r = laneRadius(cap);
    const y = dir === "down" ? LANE_Y + r + 0.2 : LANE_Y - r - 0.2;
    return {
      id: `lane-${dir}`,
      position: [POST_X, y, LANE_Z[dir] + (dir === "up" ? 0.15 : 0)],
      priority: rank(hoverLane === dir || pointAt === "lane" ? 5 : 3),
      content: (
        <span className="flex flex-col items-center gap-0.5">
          <Pill3D color={lanes[dir]} border={hoverLane === dir || pointAt === "lane" ? palette.signal : undefined} size={12}>
            {dir === "down" ? "↓ " : "↑ "}
            {dir === "down" ? COPY.scene3d.download(mbps(cap)) : COPY.scene3d.upload(mbps(cap))}
          </Pill3D>
          {/* Always said, so a phone (no hover) knows the lanes are buttons. */}
          {dir === "up" && (
            <Pill3D color={palette.text} border={pointAt === "lane" ? palette.signal : undefined} size={12}>
              {hoverLane ? COPY.scene3d.nextPlan(next.name) : COPY.scene3d.tapLane}
            </Pill3D>
          )}
        </span>
      ),
    };
  };

  const labels: SceneLabel[] = [
    {
      id: "globe",
      position: [PEDESTAL[0], PEDESTAL[1] + 1.2, PEDESTAL[2]],
      priority: rank(3),
      content: <Pill3D color={palette.text}>{COPY.scene3d.internet}</Pill3D>,
    },
    {
      id: "router",
      position: [ROUTER[0], TOP + 0.5, ROUTER[2]],
      priority: rank(3),
      content: (
        <span className="flex flex-col items-center gap-0.5">
          <Pill3D color={palette.text}>{COPY.scene3d.router}</Pill3D>
          {result.priority && (
            <Pill3D color={palette.ok} border={palette.ok} size={12}>
              {COPY.scene3d.priority}
            </Pill3D>
          )}
        </span>
      ),
    },
    {
      id: "meter",
      position: [METER[0], TOP + 0.62, METER[2]],
      priority: rank(3),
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
    // Every device carries its name, so a phone knows what to tap. When they
    // crowd a narrow stage, the ones that are off give way first.
    ...ACTIVITIES.map((a): SceneLabel => {
      const o = result.outcomes[a.id];
      const on = active.includes(a.id);
      const color = !o ? palette.muted : o.ok ? a.color : palette.danger;
      const pointed = pointAt === a.id;
      return {
        id: `act-${a.id}`,
        position: labelAt(spots[a.id]),
        priority: rank(carded === a.id || pointed ? 6 : on ? 2 : 0),
        content:
          carded === a.id ? (
            <DeviceCard activity={a} on={on} status={o?.status ?? COPY.status.off} ok={o?.ok ?? true} color={color} palette={palette} />
          ) : (
            <span className="block text-center">
              <Pill3D color={o ? a.color : palette.muted} border={pointed ? palette.signal : o ? a.color : undefined}>
                {a.short}
                {!o && <span className="font-normal opacity-80">{` · ${COPY.scene3d.off}`}</span>}
              </Pill3D>
              {o && (
                <span
                  className="mt-0.5 block whitespace-nowrap rounded px-1.5 py-0.5 font-semibold"
                  style={{ background: "rgba(0,0,0,0.72)", color: o.ok ? palette.ok : palette.danger, fontSize: "max(12px, var(--pill-min, 12px))" }}
                >
                  {o.ok ? "✓ " : "✕ "}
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
      camera={[-6.2, 8.6, 11]}
      target={[0.2, 0.6, 0]}
      fov={38}
      minDistance={4.5}
      maxDistance={22}
      labels={labels}
      // Traffic flows as light; with reduced motion nothing moves, so the stage draws only on change.
      animating={!reducedMotion}
      onMiss={() => setPicked(null)}
      shadow={{ y: 0, size: 8.4, opacity: 0.45 }}
    >
      <StageFloor radius={12} color={palette.panel} y={GROUND - 0.01} />
      <House audience={audience} palette={palette} />

      {(["down", "up"] as const).map((dir) => (
        <LanePipe
          key={dir}
          dir={dir}
          cap={dir === "down" ? plan.down : plan.up}
          used={dir === "down" ? result.usedDown : result.usedUp}
          full={full[dir]}
          color={lanes[dir]}
          hovered={hoverLane === dir || pointAt === "lane"}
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

      {/* On the sideboard: the modem, the router, and the delay meter */}
      <group position={MODEM} rotation={[0, Math.PI / 2, 0]} scale={0.4}>
        <Modem live palette={palette} reducedMotion={reducedMotion} />
      </group>
      <group position={ROUTER} rotation={[0, Math.PI / 2, 0]} scale={0.5}>
        <HomeRouter live palette={palette} accent={brand.primary} reducedMotion={reducedMotion} />
      </group>
      <CongestionGlow congested={result.congested} palette={palette} reducedMotion={reducedMotion} />
      <DelayMeter pingMs={result.pingMs} congested={result.congested} palette={palette} reducedMotion={reducedMotion} />

      {/* The gaming monitor shows the match while it's on */}
      <Monitor lit={match ? (match.ok ? ACTIVITIES.find((a) => a.id === "match")!.color : palette.danger) : null} />

      {ACTIVITIES.map((a, k) => {
        const o = result.outcomes[a.id];
        return (
          <DeviceStation
            key={a.id}
            activity={a}
            spot={spots[a.id]}
            lane={k}
            on={active.includes(a.id)}
            ok={o?.ok ?? true}
            rate={(o?.down ?? 0) + (o?.up ?? 0)}
            hovered={hoverDevice === a.id || pointAt === a.id}
            palette={palette}
            reducedMotion={reducedMotion}
            onToggle={() => {
              setPicked(a.id);
              onToggle(a.id);
            }}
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
      className="block w-[208px] whitespace-normal rounded-lg px-2.5 py-2 text-left text-[12px] leading-snug"
      style={{ background: "rgba(0,0,0,0.82)", border: `1px solid ${color}` }}
    >
      <span className="block text-[13px] font-semibold" style={{ color: on ? activity.color : palette.text }}>
        {activity.short}
      </span>
      <span className="block font-semibold" style={{ color: !on ? palette.muted : ok ? palette.ok : palette.danger }}>
        {on ? (ok ? "✓ " : "✕ ") : ""}
        {status}
      </span>
      <span className="mt-1 block" style={{ color: palette.text }}>
        {needsText(activity)}
      </span>
      <span className="block" style={{ color: palette.muted }}>
        {pingText(activity)}
      </span>
      <span className="mt-1 block" style={{ color: palette.muted }}>
        {on ? COPY.needs.tapStop : COPY.needs.tapStart}
      </span>
    </span>
  );
}

/* ----------------------------------------------------------------------------
 * The line from the street
 * ------------------------------------------------------------------------- */

const LANE_LEN = LANE_END - LANE_START;
/** Straps around the lanes: where they leave the box, at the post, and at the router. */
const STRAPS = [0, (POST_X - LANE_START) / LANE_LEN, 1];

/**
 * One direction of the line. Thickness follows the plan; light fills it as it
 * gets used, and the whole conduit glows when something fills it up.
 */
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
  const N = 120;
  const r = laneRadius(cap);
  const z = LANE_Z[dir];
  const mesh = useRef<THREE.InstancedMesh>(null);
  const core = useRef<THREE.MeshBasicMaterial>(null);
  const coreLevel = useRef(0);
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
  const seeds = useMemo(() => Array.from({ length: N }, (_, i) => [((i * 0.6180339) % 1) * Math.PI * 2, ((i * 0.41421) % 1) * 0.75]), []);
  const dot = Math.min(0.04, Math.max(0.016, r * 0.34));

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

  useFrame(({ clock }, delta) => {
    const t = reducedMotion ? 0 : clock.getElapsedTime();
    // The glow inside the conduit follows how full it is, and throbs when it's full.
    const c = core.current;
    if (c) {
      const target = 0.04 + 0.4 * fill;
      coreLevel.current = reducedMotion ? target : coreLevel.current + (target - coreLevel.current) * (1 - Math.exp(-delta * 3));
      c.opacity = coreLevel.current * (full && !reducedMotion ? 0.8 + 0.2 * Math.sin(t * 5) : 1);
    }
    const m = mesh.current;
    if (!m) return;
    // A full lane moves slower, and its packets bunch up at the router.
    const speed = full ? 0.18 : 0.34;
    for (let i = 0; i < N; i++) {
      const owner = owners[i];
      if (!owner) {
        tmp.scale.setScalar(0);
      } else {
        const p = (i / N + t * speed) % 1;
        // Distance from the street end, 0..1.
        let u: number;
        if (dir === "down") u = full ? 1 - (1 - p) * (1 - p) : p;
        else u = 1 - (full ? p * p : p);
        const [ang, rad] = seeds[i];
        tmp.position.set(LANE_START + u * LANE_LEN, LANE_Y + Math.sin(ang) * r * rad, z + Math.cos(ang) * r * rad);
        tmp.scale.setScalar(dot);
      }
      tmp.updateMatrix();
      m.setMatrixAt(i, tmp.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });

  const mid: V3 = [(LANE_START + LANE_END) / 2, LANE_Y, z];
  return (
    <group>
      {/* The conduit: a clear shell with a glow inside that rises as it fills */}
      <mesh position={mid} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[r, r, LANE_LEN, 32, 1, true]} />
        <meshStandardMaterial color={color} transparent opacity={hovered ? 0.34 : 0.2} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh position={mid} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[r * 0.62, r * 0.62, LANE_LEN, 20, 1, true]} />
        <meshBasicMaterial ref={core} color={glow(color, 1.2)} transparent opacity={0.04} depthWrite={false} toneMapped={false} />
      </mesh>
      {STRAPS.map((f) => (
        <mesh key={f} position={[LANE_START + f * LANE_LEN, LANE_Y, z]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[r, hovered ? 0.009 : 0.006, 6, 36]} />
          <meshBasicMaterial color={hovered ? glow(color, 1.4) : color} transparent opacity={hovered ? 1 : 0.6} toneMapped={false} />
        </mesh>
      ))}
      <instancedMesh ref={mesh} args={[undefined, undefined, N]} frustumCulled={false}>
        <sphereGeometry args={[1, 8, 6]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      {/* Tap target, a little fatter than the lane so a fingertip can find it */}
      <mesh
        position={mid}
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
        <cylinderGeometry args={[r + 0.1, r + 0.1, LANE_LEN, 12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * Congestion: why the match lags
 * ------------------------------------------------------------------------- */

const SEGMENTS = 8;

/** A stand-up meter on the sideboard beside the router. It climbs with the delay. */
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
    <group position={METER} rotation={[0, Math.PI / 2, 0]} scale={0.45}>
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

/**
 * A half ring on the floor in front of the router's sideboard: calm when the
 * line is clear, the danger color when packets are queuing.
 */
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
    <mesh position={[IN.x0, 0.008, ZL]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[0.8, 0.86, 48, 1, -Math.PI / 2, Math.PI]} />
      <meshBasicMaterial ref={mat} color={congested ? glow(palette.danger, 1.3) : palette.ok} transparent opacity={0.28} toneMapped={false} />
    </mesh>
  );
}

/* ----------------------------------------------------------------------------
 * Devices, and the cables that feed them from the router
 * ------------------------------------------------------------------------- */

const DOTS = 10;

function DeviceStation({
  activity,
  spot,
  lane,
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
  spot: Spot;
  /** Which strand of the cable run it takes, so cables lie side by side. */
  lane: number;
  on: boolean;
  ok: boolean;
  rate: number;
  hovered: boolean;
  palette: SpeedViewProps["palette"];
  reducedMotion: boolean;
  onToggle: () => void;
  onHover: (on: boolean) => void;
}) {
  const curve = useMemo(() => {
    const pts = [...routerOut(lane), ...ROUTES[spot.route](lane, spot.plug)].map((p) => new THREE.Vector3(...p));
    return new THREE.CatmullRomCurve3(pts, false, "centripetal");
  }, [spot, lane]);
  const tube = useMemo(() => new THREE.TubeGeometry(curve, 120, 0.011, 6, false), [curve]);
  useEffect(() => () => tube.dispose(), [tube]);
  const dots = useRef<THREE.InstancedMesh>(null);
  const tmp = useMemo(() => new THREE.Object3D(), []);
  const color = !on ? palette.line : ok ? activity.color : palette.danger;
  const lit = on ? (ok ? activity.color : palette.danger) : null;
  // More traffic, faster light. Starved activities stutter.
  const speed = on ? 0.1 + Math.min(0.5, Math.log10(1 + rate) * 0.14) : 0;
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
      curve.getPointAt(Math.min(1, inward ? u : 1 - u), tmp.position);
      tmp.updateMatrix();
      m.setMatrixAt(i, tmp.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });

  const [w, h, d] = spot.hit;
  return (
    <group>
      <mesh geometry={tube}>
        <meshStandardMaterial color={color} emissive={on ? color : "#000"} emissiveIntensity={on ? 0.45 : 0} roughness={0.5} />
      </mesh>
      <instancedMesh ref={dots} args={[undefined, undefined, DOTS]} frustumCulled={false}>
        <sphereGeometry args={[0.03, 10, 8]} />
        <meshBasicMaterial color={glow(color, 1.4)} toneMapped={false} />
      </instancedMesh>
      <group
        position={spot.pos}
        rotation={[0, spot.rot, 0]}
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
        {/* A ring under it that's lit while it runs, and a white one on hover */}
        {lit && (
          <mesh position={[0, 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[spot.ring - 0.022, spot.ring, 48]} />
            <meshBasicMaterial color={glow(lit, 1.3)} toneMapped={false} />
          </mesh>
        )}
        {hovered && (
          <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[spot.ring + 0.02, spot.ring + 0.04, 48]} />
            <meshBasicMaterial color={palette.text} toneMapped={false} transparent opacity={0.85} />
          </mesh>
        )}
        <group scale={spot.scale}>
          <Gadget kind={activity.device} lit={lit} ok={ok} rate={rate} reducedMotion={reducedMotion} />
        </group>
        {/* An invisible hit area a little bigger than the device, so it's easy to tap */}
        <mesh position={[0, h / 2, 0]}>
          <boxGeometry args={[w, h, d]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
}
