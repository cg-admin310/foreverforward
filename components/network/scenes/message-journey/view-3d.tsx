"use client";

// Where a request goes, in 3D. On the left, the place you're sitting (a living
// room or a café); in the middle, the internet's routers and its phone book;
// on the right, the website's servers. Wi-Fi is drawn as dashed radio, the
// long-haul links as yellow fiber on the ground, and the packets travel above.
//
// Every stop can be tapped to see what it knows about you. A ring on the
// floor marks each one: faint at rest, bright under the pointer, solid when
// its card is open.

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Line, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { Pill3D, Stage3D, type SceneLabel } from "../stage-3d";
import { CABLE, CableTube, HomeRouter, Person, PlankFloor, ServerTower, glow, type V3 } from "../kit";
import type { ScenePalette } from "../theme";
import type { JourneyViewProps, Run } from "./index";
import { journeyCopy as copy, stopName } from "./copy";
import { DnsServer, InternetRouter, SiteRack, VpnServer } from "./gear";
import { Cafe, LivingRoom, MediaConsole, PhoneOnStand, useRoomParts, type RoomParts } from "./rooms";
import { StopCard } from "./stop-card";
import {
  LINKS,
  PACKET_Y,
  SITE,
  along,
  lookupPath,
  nodesFor,
  packetPaths,
  packetPoints3D,
  packetProgress,
  type JourneyNode,
  type JourneyNodeId,
} from "./model";

/** How high each stop's label floats. */
const LABEL_Y: Record<JourneyNodeId, number> = {
  phone: 1.85,
  wifi: 1.75,
  spy: 1.8,
  isp: 1.35,
  dns: 1.42,
  r1: 1.25,
  r2: 1.25,
  vpn: 1.6,
  site: 2.0,
};

/** The invisible box around each stop that takes taps: its size and the height of its middle. */
const HIT: Record<JourneyNodeId, { size: V3; y: number }> = {
  phone: { size: [1.0, 1.5, 1.0], y: 0.75 },
  wifi: { size: [1.4, 1.3, 0.9], y: 0.65 },
  spy: { size: [0.9, 1.5, 0.9], y: 0.75 },
  isp: { size: [1.1, 1.1, 0.95], y: 0.55 },
  dns: { size: [1.05, 1.15, 0.9], y: 0.58 },
  r1: { size: [1.15, 1.0, 0.9], y: 0.5 },
  r2: { size: [1.15, 1.0, 0.9], y: 0.5 },
  vpn: { size: [1.1, 1.1, 0.95], y: 0.55 },
  site: { size: [1.2, 1.6, 0.95], y: 0.8 },
};

/** The floor ring under each stop. The café's router sits on a counter, so its ring is up there with it. */
function ringFor(id: JourneyNodeId, cafe: boolean): { r: number; y: number } {
  switch (id) {
    case "phone":
      return { r: 0.72, y: 0.036 };
    case "wifi":
      return cafe ? { r: 0.52, y: 0.522 } : { r: 0.98, y: 0.036 };
    case "spy":
      return { r: 0.6, y: 0.014 };
    case "site":
      return { r: 0.98, y: 0.014 };
    case "dns":
      return { r: 0.82, y: 0.014 };
    default:
      return { r: 0.88, y: 0.014 };
  }
}

const WIRELESS = new Set(["phone-wifi", "wifi-spy"]);
/** How far behind a packet each dot of its trail follows, as a part of the whole road. */
const TRAIL = [0.02, 0.03, 0.04, 0.05];
const TRAIL_SIZE = [0.13, 0.1, 0.075, 0.05];

function setCursor(on: boolean) {
  document.body.style.cursor = on ? "pointer" : "";
}

export default function Journey3D({ place, tunnel, phase, run, selected, hovered, pointAt, palette, brand, reducedMotion, onSelect, onHover }: JourneyViewProps) {
  const nodes = useMemo(() => nodesFor(place, tunnel), [place, tunnel]);
  const at = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  const parts = useRoomParts();
  const roads = useMemo(() => packetPaths(tunnel).map((path, i) => packetPoints3D(at, path, i)), [at, tunnel]);
  const lookupRoad = useMemo(
    () =>
      lookupPath(tunnel).map((id) => {
        const [x, , z] = at.get(id)!.pos;
        return [x, PACKET_Y, z];
      }),
    [at, tunnel]
  );
  const sending = phase === "sending" || phase === "arrived";
  const cafe = place === "cafe";
  // Which packets have reached the site this run: three updates per request, not one a frame.
  const [docked, setDocked] = useState<{ run: Run | null; ids: number[] }>({ run: null, ids: [] });
  const landed = phase === "arrived" ? roads.map((_, i) => i) : docked.run === run ? docked.ids : [];

  useEffect(
    () => () => {
      document.body.style.cursor = "";
    },
    []
  );

  const trailMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: glow(palette.signal, 1.5),
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    [palette.signal]
  );
  useEffect(() => () => trailMat.dispose(), [trailMat]);

  const tunnelGeo = useMemo(() => {
    if (!tunnel) return null;
    const p = (["phone", "wifi", "isp", "r1", "vpn"] as JourneyNodeId[]).map((id) => {
      const [x, , z] = at.get(id)!.pos;
      return new THREE.Vector3(x, 0.75, z);
    });
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p, false, "catmullrom", 0.2), 100, 0.48, 20, false);
  }, [tunnel, at]);
  useEffect(() => () => tunnelGeo?.dispose(), [tunnelGeo]);

  const small = { fontSize: "max(12px, var(--pill-min, 12px))", textShadow: "0 1px 3px rgba(0,0,0,0.95)" };
  const labels: SceneLabel[] = nodes.map((n) => {
    const spy = n.id === "spy";
    const lit = selected === n.id || hovered === n.id || pointAt === n.id;
    // The stop the next step needs (or the one under the pointer) says it can be tapped.
    const cue = (pointAt === n.id || hovered === n.id) && selected !== n.id;
    return {
      id: `node-${n.id}`,
      position: [n.pos[0], LABEL_Y[n.id], n.pos[2]],
      priority: cue || selected === n.id ? 6 : spy || n.id === "wifi" || n.id === "phone" || n.id === "site" ? 3 : 1,
      content: (
        <span className="block text-center">
          <Pill3D color={spy ? palette.danger : palette.text} border={lit ? (spy ? palette.danger : palette.signal) : undefined}>
            {stopName(n.id, place, SITE)}
          </Pill3D>
          {n.tag && (
            <span className="mx-auto mt-0.5 block w-fit whitespace-nowrap rounded-md px-1.5 py-0.5 font-semibold leading-tight" style={{ ...small, background: "rgba(6,12,30,0.82)" }}>
              <span className="block" style={{ color: palette.muted }}>
                {copy.tags[n.tag.kind]}
              </span>
              <span className="block tabular-nums" style={{ color: palette.signal }}>
                {n.tag.value}
              </span>
            </span>
          )}
          {cue && (
            <span className="mt-0.5 block">
              <Pill3D color={palette.signal} border={palette.signal} size={12}>
                {copy.labels.tapToSee}
              </Pill3D>
            </span>
          )}
        </span>
      ),
    };
  });
  labels.push(
    {
      id: "zone-here",
      position: [-6.1, 0.05, 2.0 + (cafe ? 2.2 : 0)],
      content: (
        <Pill3D color={palette.muted} size={12}>
          {cafe ? copy.labels.zone.cafe : copy.labels.zone.home}
        </Pill3D>
      ),
    },
    {
      id: "zone-net",
      position: [1.2, 0.05, 3.6],
      content: (
        <Pill3D color={palette.muted} size={12}>
          {copy.labels.zone.internet}
        </Pill3D>
      ),
    }
  );

  // Each packet's number shows once it has arrived, in the row beside the site, so the order (1, 3, 2) can be read.
  for (const i of landed) {
    const road = roads[i];
    if (!road) continue;
    const end = road[road.length - 1];
    labels.push({
      id: `packet-${i}`,
      priority: 5,
      position: [end[0], end[1] + 0.45, end[2]],
      content: (
        <Pill3D color={palette.text} border={palette.signal} size={13}>
          {copy.labels.packet(i + 1, roads.length)}
        </Pill3D>
      ),
    });
  }
  if (sending && cafe) {
    const spy = at.get("spy")!.pos;
    labels.push({
      id: "spy-view",
      priority: 7,
      position: [spy[0] + 2.6, 1.0, spy[2] + 0.6],
      content: (
        <span
          className="block w-[min(13.5rem,58vw)] whitespace-normal rounded-lg px-2.5 py-1.5 leading-snug"
          style={{
            background: "rgba(0,0,0,0.8)",
            color: palette.text,
            border: `1px solid ${tunnel ? palette.line : palette.danger}`,
            fontSize: "max(13px, var(--pill-min, 12px))",
          }}
        >
          {tunnel ? copy.watcher.on : copy.watcher.off(SITE)}
        </span>
      ),
    });
  }

  return (
    <div className="relative h-full w-full">
      <Stage3D
        palette={palette}
        label={copy.stage}
        camera={[0.2, 8.6, 10.8]}
        target={[-0.2, 0.5, 0.6]}
        minDistance={7}
        maxDistance={26}
        labels={labels}
        // Only the lookup and the packets move; the rest of the time the stage draws on change.
        animating={!!run && !reducedMotion}
        shadow={{ y: 0, size: 24, opacity: 0.5 }}
        onMiss={() => onSelect(null)}
      >
        <Grounds cafe={cafe} palette={palette} />
        {cafe ? <Cafe k={parts} accent={brand.primary} /> : <LivingRoom k={parts} />}

        {LINKS.filter(([a, b]) => at.has(a) && at.has(b)).map(([a, b]) => (
          <JourneyLink key={`${a}-${b}`} a={at.get(a)!} b={at.get(b)!} palette={palette} home={!cafe} />
        ))}

        {tunnelGeo && (
          <mesh geometry={tunnelGeo}>
            <meshPhysicalMaterial color={palette.signal} transparent opacity={0.16} roughness={0.1} depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
        )}

        {nodes.map((n) => (
          <Stop
            key={n.id}
            node={n}
            parts={parts}
            cafe={cafe}
            tone={n.id === "spy" ? palette.danger : palette.signal}
            idle={palette.muted}
            hot={hovered === n.id || pointAt === n.id}
            open={selected === n.id}
            onSelect={onSelect}
            onHover={onHover}
          >
            <StopBody id={n.id} parts={parts} palette={palette} accent={brand.primary} cafe={cafe} tunnel={tunnel} reducedMotion={reducedMotion} />
          </Stop>
        ))}

        {phase === "lookup" && run && <LookupBall road={lookupRoad} run={run} parts={parts} color={palette.signal} trail={trailMat} />}

        {sending && (
          <PacketFlight
            roads={roads}
            run={phase === "sending" ? run : null}
            tunnel={tunnel}
            stripe={tunnel ? palette.signal : brand.primary}
            wrap={palette.signal}
            parts={parts}
            trail={trailMat}
            onDock={(i) =>
              setDocked((d) => (d.run !== run ? { run, ids: [i] } : d.ids.includes(i) ? d : { run, ids: [...d.ids, i] }))
            }
          />
        )}
      </Stage3D>

      {/* On small screens the side panel is below the scene, so the open card also shows here, at the top (the stage's buttons are along the bottom). Tap it to close. */}
      {selected && (
        <div aria-hidden data-stage-hud className="absolute left-2 right-14 top-2 cursor-pointer lg:hidden" onClick={() => onSelect(null)}>
          <StopCard id={selected} place={place} tunnel={tunnel} palette={palette} compact />
        </div>
      )}
    </div>
  );
}

/** How far a run has played, 0 to 1, on the frame clock. */
const progressOf = (run: Run) => Math.min(1, Math.max(0, (performance.now() - run.start) / run.duration));

/** The address lookup: a glowing ball and its trail, moved every frame with refs. */
function LookupBall({ road, run, parts, color, trail }: { road: number[][]; run: Run; parts: RoomParts; color: string; trail: THREE.Material }) {
  const ball = useRef<THREE.Mesh>(null);
  const dots = useRef<(THREE.Mesh | null)[]>([]);
  useFrame(() => {
    const t = progressOf(run);
    const p = along(road, t);
    ball.current?.position.set(p[0], p[1], p[2]);
    TRAIL.forEach((back, k) => {
      const q = along(road, Math.max(0, t - back * 0.6));
      dots.current[k]?.position.set(q[0], q[1], q[2]);
    });
  });
  const start = road[0] as V3;
  return (
    <>
      <mesh ref={ball} geometry={parts.ball} position={start} scale={0.3}>
        <meshBasicMaterial color={glow(color, 2)} toneMapped={false} />
      </mesh>
      {TRAIL.map((_, k) => (
        <mesh key={k} ref={(m) => void (dots.current[k] = m)} geometry={parts.ball} material={trail} position={start} scale={TRAIL_SIZE[k] * 1.2} />
      ))}
    </>
  );
}

/**
 * The packets on their way: each envelope and its trail moved every frame
 * with refs. It tells the scene once when each one reaches the site.
 * Without a run (arrived, or reduced motion) they sit in their row.
 */
function PacketFlight({
  roads,
  run,
  tunnel,
  stripe,
  wrap,
  parts,
  trail,
  onDock,
}: {
  roads: number[][][];
  run: Run | null;
  tunnel: boolean;
  stripe: string;
  wrap: string;
  parts: RoomParts;
  trail: THREE.Material;
  onDock: (i: number) => void;
}) {
  const env = useRef<(THREE.Group | null)[]>([]);
  const dots = useRef<(THREE.Mesh | null)[][]>([]);
  const told = useRef<Set<number>>(new Set());
  const invalidate = useThree((s) => s.invalidate);
  // A new run starts the count again. No run (it's over): every packet sits in its place in the row.
  useEffect(() => {
    told.current = new Set();
    if (run) return;
    roads.forEach((road, i) => {
      const end = road[road.length - 1];
      env.current[i]?.position.set(end[0], end[1], end[2]);
      if (env.current[i]) env.current[i]!.visible = true;
      dots.current[i]?.forEach((m) => m && (m.visible = false));
    });
    invalidate();
  }, [run, roads, invalidate]);
  useFrame(() => {
    if (!run) return;
    const tt = progressOf(run);
    roads.forEach((road, i) => {
      const u = packetProgress(tt, i);
      const g = env.current[i];
      if (g) {
        g.visible = u > 0;
        const p = along(road, u);
        g.position.set(p[0], p[1], p[2]);
      }
      TRAIL.forEach((back, k) => {
        const m = dots.current[i]?.[k];
        if (!m) return;
        m.visible = u > 0 && u < 1;
        const q = along(road, Math.max(0, u - back));
        m.position.set(q[0], q[1], q[2]);
      });
      if (u >= 1 && !told.current.has(i)) {
        told.current.add(i);
        onDock(i);
      }
    });
  });
  return (
    <>
      {roads.map((road, i) => {
        const end = road[road.length - 1] as V3;
        return (
          <group key={i}>
            <group ref={(g) => void (env.current[i] = g)} position={end} visible={!run}>
              <Envelope sealed={tunnel} stripe={stripe} wrap={wrap} parts={parts} />
            </group>
            {TRAIL.map((_, k) => (
              <mesh
                key={k}
                ref={(m) => {
                  (dots.current[i] ??= [])[k] = m;
                }}
                geometry={parts.ball}
                material={trail}
                position={end}
                scale={TRAIL_SIZE[k]}
                visible={false}
              />
            ))}
          </group>
        );
      })}
    </>
  );
}

/** A packet: an envelope with its address on it. In the tunnel it's sealed inside a second wrapper. */
function Envelope({ sealed, stripe, wrap, parts }: { sealed: boolean; stripe: string; wrap: string; parts: RoomParts }) {
  return (
    <group>
      <RoundedBox args={[0.42, 0.28, 0.06]} radius={0.02} smoothness={2}>
        <meshStandardMaterial color={sealed ? "#1C2333" : "#F4F1EA"} roughness={0.6} />
      </RoundedBox>
      {/* The flap */}
      {[-1, 1].map((s) => (
        <mesh key={s} geometry={parts.box} position={[s * 0.105, 0.07, 0.031]} rotation={[0, 0, s * 0.588]} scale={[0.252, 0.008, 0.004]}>
          <meshStandardMaterial color={sealed ? "#3A4663" : "#CFC8B8"} roughness={0.7} />
        </mesh>
      ))}
      {/* The address */}
      <mesh position={[0, -0.075, 0.031]}>
        <planeGeometry args={[0.22, 0.034]} />
        <meshBasicMaterial color={stripe} toneMapped={false} />
      </mesh>
      {sealed && (
        <mesh geometry={parts.box} scale={[0.52, 0.38, 0.16]}>
          <meshBasicMaterial color={wrap} wireframe />
        </mesh>
      )}
    </group>
  );
}

function Grounds({ cafe, palette }: { cafe: boolean; palette: ScenePalette }) {
  return (
    <group>
      {/* Where you are */}
      <RoundedBox args={[5.6, 0.16, cafe ? 7.4 : 5.2]} radius={0.05} position={[-6.1, -0.08, cafe ? 1.1 : 0]}>
        <meshStandardMaterial color={cafe ? "#3E342C" : "#4A3527"} roughness={0.65} />
      </RoundedBox>
      <PlankFloor
        size={[5.5, cafe ? 7.3 : 5.1]}
        position={[-6.1, 0.002, cafe ? 1.1 : 0]}
        tone={cafe ? "#4E4036" : "#5E412E"}
        boardsAcross={cafe ? 20 : 14}
      />
      {/* The internet: a dark grid */}
      <mesh position={[2.2, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[11.5, 9]} />
        <meshStandardMaterial color={palette.panel} roughness={0.9} />
      </mesh>
      <gridHelper args={[11, 11, palette.line, palette.line]} position={[2.2, -0.01, 0]} />
    </group>
  );
}

function JourneyLink({ a, b, palette, home }: { a: JourneyNode; b: JourneyNode; palette: ScenePalette; home: boolean }) {
  const key = `${a.id}-${b.id}`;
  const wireless = WIRELESS.has(key);
  const points = useMemo(() => {
    const A = new THREE.Vector3(a.pos[0], 0.03, a.pos[2]);
    const B = new THREE.Vector3(b.pos[0], 0.03, b.pos[2]);
    if (wireless) {
      const A2 = new THREE.Vector3(a.pos[0], 0.9, a.pos[2]);
      const B2 = new THREE.Vector3(b.pos[0], 0.9, b.pos[2]);
      const mid = A2.clone().lerp(B2, 0.5);
      mid.y += 0.6;
      return new THREE.QuadraticBezierCurve3(A2, mid, B2).getPoints(28);
    }
    const mid = A.clone().lerp(B, 0.5);
    return [A, mid, B];
  }, [a, b, wireless]);
  if (wireless) {
    const spy = key === "wifi-spy";
    return <Line points={points} color={spy ? palette.danger : palette.signal} lineWidth={1.5} dashed dashSize={0.18} gapSize={0.14} />;
  }
  // The line from the router to the provider is coax at home; everything past it is long-haul fiber.
  const color = key === "wifi-isp" && home ? CABLE.coax : CABLE.fiber;
  return <CableTube points={points} color={color} radius={0.04} glow={0.15} />;
}

/**
 * One stop: whatever stands there, a ring on the floor that shows it can be
 * tapped, and an invisible box that takes the taps.
 */
function Stop({
  node,
  parts,
  cafe,
  tone,
  idle,
  hot,
  open,
  onSelect,
  onHover,
  children,
}: {
  node: JourneyNode;
  parts: RoomParts;
  cafe: boolean;
  /** The ring's color when it's lit. */
  tone: string;
  /** And when it's at rest. */
  idle: string;
  hot: boolean;
  open: boolean;
  onSelect: (id: JourneyNodeId) => void;
  onHover: (id: JourneyNodeId | null) => void;
  children: React.ReactNode;
}) {
  const [x, , z] = node.pos;
  const ring = ringFor(node.id, cafe);
  const hit = HIT[node.id];
  const lit = hot || open;
  return (
    <group position={[x, 0, z]}>
      {children}
      <group position={[0, ring.y, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={ring.r * (hot && !open ? 1.06 : 1)}>
        <mesh geometry={parts.ring}>
          <meshBasicMaterial color={lit ? glow(tone, open ? 2.4 : 2) : idle} transparent opacity={lit ? 0.95 : 0.3} toneMapped={false} depthWrite={false} />
        </mesh>
        {open && (
          <mesh geometry={parts.disc} position={[0, 0, -0.002]}>
            <meshBasicMaterial color={tone} transparent opacity={0.12} toneMapped={false} depthWrite={false} />
          </mesh>
        )}
      </group>
      <mesh
        position={[0, hit.y, 0]}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          onSelect(node.id);
        }}
        onPointerOver={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          setCursor(true);
          onHover(node.id);
        }}
        onPointerOut={() => {
          setCursor(false);
          onHover(null);
        }}
      >
        <boxGeometry args={hit.size} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

/** What stands at each stop. */
function StopBody({
  id,
  parts,
  palette,
  accent,
  cafe,
  tunnel,
  reducedMotion,
}: {
  id: JourneyNodeId;
  parts: RoomParts;
  palette: ScenePalette;
  accent: string;
  cafe: boolean;
  tunnel: boolean;
  reducedMotion: boolean;
}) {
  switch (id) {
    case "phone":
      return <PhoneOnStand k={parts} cafe={cafe} color={tunnel ? palette.signal : accent} />;
    case "wifi":
      // At home the router sits on a low cabinet; at the café, on the counter.
      return (
        <group>
          {!cafe && <MediaConsole k={parts} />}
          <group position={[0, cafe ? 0.51 : 0.5, 0]} scale={0.8}>
            <HomeRouter live palette={palette} accent={accent} reducedMotion={reducedMotion} />
          </group>
        </group>
      );
    case "spy":
      return (
        <group rotation={[0, -0.6, 0]}>
          <Person color="#4A4F5A" accent={palette.danger} />
        </group>
      );
    case "isp":
      return <ServerTower live palette={palette} accent={accent} reducedMotion={reducedMotion} units={3} />;
    case "dns":
      return <DnsServer palette={palette} accent={accent} reducedMotion={reducedMotion} label={copy.labels.dnsPlate} />;
    case "vpn":
      return <VpnServer palette={palette} reducedMotion={reducedMotion} />;
    case "site":
      return <SiteRack palette={palette} accent={accent} reducedMotion={reducedMotion} name={SITE} />;
    case "r1":
    case "r2":
      return <InternetRouter palette={palette} accent={accent} reducedMotion={reducedMotion} />;
  }
}
