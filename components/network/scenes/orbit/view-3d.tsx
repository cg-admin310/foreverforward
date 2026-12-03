"use client";

// Internet from orbit, in 3D: a planet, low-orbit satellites moving around
// it, one high-orbit satellite parked over the equator, three customers (a
// farm, a ship and a TV channel) and a ground station. Tap a customer to
// serve them, tap a satellite to use its orbit, tap the ground station to
// read what it's for. Each satellite's reach is drawn on the ground as a
// glowing patch, so coverage can be seen, not just read.

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { Line } from "@react-three/drei";
import * as THREE from "three";
import { Pill3D, Stage3D, type SceneLabel } from "../stage-3d";
import type { ScenePalette } from "../theme";
import {
  DISH_LIFT,
  FARM_RING,
  GEO_LON,
  ORBITS,
  R_EARTH,
  R_GEO,
  R_LEO,
  SHIP_PATH,
  SHIP_SHORE_DEG,
  SIM_MIN,
  along,
  latLon,
  ringAngle,
  route3D,
  servingSat,
  siteAt,
  type Customer,
  type V3,
} from "./model";
import { orbitCopy as copy } from "./copy";
import type { OrbitViewProps } from "./index";
import { Atmosphere, Earth } from "./earth";
import { GeoSat, LeoSat, useSatKit, type SatKit } from "./satellites";
import { GroundSite, HomeSite, ShipSite, StudioSite, type SiteProps } from "./ground";

const UP = new THREE.Vector3(0, 1, 0);
const RAD = Math.PI / 180;
const AT = {
  farm: siteAt("farm", R_EARTH),
  ship: siteAt("ship", R_EARTH),
  tv: siteAt("tv", R_EARTH),
  station: siteAt("station", R_EARTH),
};
const UNIT = {
  farm: siteAt("farm", 1),
  ship: siteAt("ship", 1),
  tv: siteAt("tv", 1),
  station: siteAt("station", 1),
};
const GEO_AT = latLon(0, GEO_LON, R_GEO);
const GEO_DIR = latLon(0, GEO_LON, 1);
const FARM_SAT = FARM_RING.at(0, R_LEO);
const FARM_AXIS = new THREE.Vector3(...FARM_RING.axis);
const SHIP_SAT = SHIP_PATH.at(0, R_LEO);
const SHIP_DIR = SHIP_PATH.at(0, 1);
const TV_SAT = siteAt("tv", R_LEO);
const TV_DIR = UNIT.tv;

// The scene is tipped -90° around X so high orbit (over the equator) sits
// above the globe on screen. Labels live outside the scene, so tip them too.
const tip = (p: V3): V3 => [p[0], p[2], -p[1]];
/** A label spot: a point in the scene, pushed outward from the planet and tipped. */
function lifted(p: V3, by: number): V3 {
  const len = Math.hypot(p[0], p[1], p[2]);
  const k = (len + by) / len;
  return tip([p[0] * k, p[1] * k, p[2] * k]);
}
const LABEL_AT = {
  geo: lifted(GEO_AT, 0.62),
  farm: lifted(latLon(-22, -44, R_EARTH), 0.3),
  station: lifted(latLon(-38, -8, R_EARTH), 0.25),
  ship: lifted(latLon(-72, 24, R_EARTH), 0.25),
  tv: lifted(latLon(-4, 56, R_EARTH), 0.3),
  laser: lifted(SHIP_PATH.at(SHIP_SHORE_DEG / 2, R_LEO), 0.7),
  shipSat: lifted(SHIP_SAT, 0.55),
  scale: [0, -2.7, 0] as V3,
};

/** A fixed starfield, spread with a seeded sequence so it never jumps between renders. */
function starPoints(count: number, r: number): Float32Array {
  const out = new Float32Array(count * 3);
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < count; i++) {
    const u = rand() * 2 - 1;
    const th = rand() * Math.PI * 2;
    const rad = Math.sqrt(1 - u * u);
    out[i * 3] = Math.cos(th) * rad * r;
    out[i * 3 + 1] = u * r;
    out[i * 3 + 2] = Math.sin(th) * rad * r;
  }
  return out;
}

/** One straight stretch of a signal's trip: where it starts, which way it points, and when it's travelled. */
interface Leg {
  at: V3;
  quat: THREE.Quaternion;
  len: number;
  /** The part of the whole trip (0..1) this stretch covers. */
  from: number;
  to: number;
  /** Satellite to satellite, by laser. The first and last stretches are radio. */
  laser: boolean;
}

function legsOf(points: V3[]): Leg[] {
  const raw = points.slice(1).map((b, i) => {
    const a = points[i];
    const dir = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const len = dir.length();
    return { at: a, quat: new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize()), len, laser: i > 0 && i < points.length - 2 };
  });
  const total = raw.reduce((sum, leg) => sum + leg.len, 0);
  const out: Leg[] = [];
  let run = 0;
  for (const leg of raw) {
    const from = run / total;
    run += leg.len;
    out.push({ ...leg, from, to: run / total });
  }
  return out;
}

const PLANES = [
  { tilt: 0.92, spin: 0.0, speed: 0.22 },
  { tilt: 0.92, spin: 2.1, speed: 0.22 },
  { tilt: 0.6, spin: 4.2, speed: 0.26 },
];
const SATS_PER_PLANE = 8;

export default function Orbit3D({
  customer,
  plan,
  shown,
  t,
  busy,
  served,
  seen,
  stationOpen,
  hovered,
  palette,
  brand,
  reducedMotion,
  onCustomer,
  onOrbit,
  onStation,
  onHover,
  onMiss,
}: OrbitViewProps) {
  const stars = useMemo(() => starPoints(1400, 60), []);
  const kit = useSatKit(palette.signal, palette.ok, palette.danger, brand.primary);
  // Where the low-orbit satellite under the pointer is, for its label.
  const [leoAt, setLeoAt] = useState<V3 | null>(null);

  useEffect(
    () => () => {
      document.body.style.cursor = "";
    },
    []
  );

  const finished = shown !== null && t >= 1;
  // The farm's ring, drawn whenever low orbit is the farm's plan; during its
  // test the ring turns through SIM_MIN minutes.
  const farmRing = customer === "farm" && plan.orbit === "low";
  const ringCount = shown?.ring ? shown.ring.count : plan.count;
  const minute = shown?.ring ? t * SIM_MIN : 0;
  const serving = farmRing ? servingSat(ringCount, minute) : null;
  const ringTesting = farmRing && !!shown?.ring;

  // Every other test is a signal travelling a path.
  const path = useMemo(() => (shown && !shown.ring ? route3D(shown.customer, shown.plan) : null), [shown]);
  const legs = useMemo(() => (path ? legsOf(path) : null), [path]);
  const head = path && t < 1 ? (along(path, t) as V3) : null;

  // The farm's live link: up to whichever satellite is overhead, down to the ground station.
  const farmLink = useMemo(() => {
    if (!ringTesting || serving === null) return null;
    const sat = FARM_RING.at(ringAngle(serving, ringCount, minute), R_LEO);
    return legsOf([siteAt("farm", R_EARTH + DISH_LIFT), sat, siteAt("station", R_EARTH + DISH_LIFT)]);
  }, [ringTesting, serving, ringCount, minute]);

  const hoverLeo = (at: V3 | null) => {
    setLeoAt(at);
    onHover(at ? "low" : null);
  };

  const shipLow = customer === "ship" && plan.orbit === "low";
  const tvLow = customer === "tv" && plan.orbit === "low";
  const high = plan.orbit === "high";

  /** The color a site's ring shows: how its last test went, or the signal color. */
  const tone = (c: Customer): string | undefined => {
    if (c !== customer) return served[c] ? palette.ok : undefined;
    if (ringTesting && c === "farm") return serving === null ? palette.danger : palette.ok;
    if (finished && shown?.customer === c) return shown.served ? palette.ok : palette.danger;
    return undefined;
  };

  const note = (text: string, color: string) => (
    <span className="mt-0.5 block whitespace-nowrap text-center text-[10px] font-semibold" style={{ color, textShadow: "0 1px 3px rgba(0,0,0,0.95)" }}>
      {text}
    </span>
  );

  const pill = (text: string, on: boolean, notes: React.ReactNode[] = []) => (
    <span className="block text-center">
      <Pill3D color={palette.text} border={on ? palette.signal : undefined}>
        {text}
      </Pill3D>
      {notes}
    </span>
  );

  const geoNotes: React.ReactNode[] = [];
  if (hovered === "high" && !high) geoNotes.push(<span key="a">{note(copy.labels.tapToChoose, palette.signal)}</span>);
  else if (high) geoNotes.push(<span key="a">{note(copy.labels.chosen, palette.signal)}</span>);
  if (seen.high) geoNotes.push(<span key="b">{note(copy.labels.each(ORBITS.high.shortMs), palette.signal)}</span>);
  if (seen.high && high) geoNotes.push(<span key="c">{note(copy.labels.sees(ORBITS.high.coverPct), palette.muted)}</span>);

  const siteNotes = (c: Customer): React.ReactNode[] => {
    if (c === customer) {
      if (ringTesting && c === "farm")
        return [<span key="s">{note(serving === null ? copy.labels.dropped : copy.labels.up, serving === null ? palette.danger : palette.ok)}</span>];
      return [];
    }
    if (served[c]) return [<span key="s">{note(copy.labels.served, palette.ok)}</span>];
    return hovered === c ? [<span key="s">{note(copy.labels.tapToPick, palette.signal)}</span>] : [];
  };

  const labels: SceneLabel[] = [
    { id: "geo", position: LABEL_AT.geo, content: pill(copy.labels.high, high || hovered === "high", geoNotes) },
    ...(["farm", "ship", "tv"] as Customer[]).map((c) => ({
      id: c,
      position: LABEL_AT[c],
      priority: c === customer ? 2 : 1,
      content: pill(copy.customers[c].site, c === customer || hovered === c, siteNotes(c)),
    })),
    {
      id: "station",
      position: LABEL_AT.station,
      content: pill(copy.labels.station, hovered === "station" || stationOpen, hovered === "station" ? [<span key="s">{note(copy.labels.whatItDoes, palette.signal)}</span>] : []),
    },
    {
      id: "scale",
      position: LABEL_AT.scale,
      content: (
        <span className="whitespace-nowrap text-[11px]" style={{ color: palette.muted }}>
          {copy.labels.squeezed}
        </span>
      ),
    },
  ];
  if (leoAt) {
    labels.push({
      id: "leo",
      position: [leoAt[0], leoAt[1] + 0.62, leoAt[2]],
      priority: 3,
      content: pill(copy.orbits.low.satellite, true, [
        <span key="s">{note(plan.orbit === "low" ? copy.labels.chosen : copy.labels.tapToChoose, palette.signal)}</span>,
      ]),
    });
  }
  if (shown?.verdict === "ship-laser") {
    labels.push({
      id: "laser",
      position: LABEL_AT.laser,
      content: (
        <span className="block text-center">
          <Pill3D color={palette.ok} size={10}>
            {copy.labels.laser}
          </Pill3D>
        </span>
      ),
    });
  }
  if (shown?.verdict === "ship-stranded" && finished) {
    labels.push({
      id: "nostation",
      position: LABEL_AT.shipSat,
      priority: 2,
      content: (
        <Pill3D color={palette.danger} border={palette.danger} size={10}>
          {copy.labels.noStation}
        </Pill3D>
      ),
    });
  }

  const site = (c: Customer): SiteProps => ({
    kit,
    position: AT[c],
    palette,
    picked: c === customer,
    hot: hovered === c,
    tone: tone(c),
    pulse: busy && shown?.customer === c,
    reducedMotion,
    onPick: () => onCustomer(c),
    onHover: (on) => onHover(on ? c : null),
  });

  const stationTone = finished && shown && shown.customer !== "tv" ? (shown.served ? palette.ok : undefined) : undefined;

  return (
    <Stage3D
      labels={labels}
      palette={palette}
      label={copy.stage}
      camera={[0, 2.2, 12.4]}
      target={[0, 1.25, 0]}
      minDistance={7}
      maxDistance={20}
      maxPolar={Math.PI}
      autoRotate={false}
      onMiss={onMiss}
    >
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[stars, 3]} />
        </bufferGeometry>
        <pointsMaterial color="#FFFFFF" size={0.1} sizeAttenuation transparent opacity={0.8} fog={false} />
      </points>
      <group rotation={[-Math.PI / 2, 0, 0]}>
        {/* The planet: land, sea, clouds, a day side and a night side, with a
            faint grid on top so it still reads as a diagram. */}
        <Earth radius={R_EARTH * 0.995} home={UNIT.farm} station={UNIT.station} tv={UNIT.tv} sea={UNIT.ship} reducedMotion={reducedMotion} />
        <Graticule color={palette.signal} />
        <Atmosphere radius={R_EARTH} />
        {/* The planet is solid to the pointer too: nothing behind it can be
            tapped or lit up through it, and a tap on it closes the card. */}
        <mesh
          geometry={kit.sphere}
          material={kit.hit}
          scale={R_EARTH}
          onClick={(e: ThreeEvent<MouseEvent>) => {
            e.stopPropagation();
            onMiss();
          }}
          onPointerOver={(e: ThreeEvent<PointerEvent>) => e.stopPropagation()}
        />

        {/* High orbit: its ring, the satellite, and (when it's the plan) the third of Earth it serves. */}
        <OrbitRing radius={R_GEO} color={high ? palette.signal : palette.line} strong={high} />
        <GeoSat
          kit={kit}
          position={GEO_AT}
          lit={high}
          hot={hovered === "high"}
          onPick={() => onOrbit("high")}
          onHover={(on) => onHover(on ? "high" : null)}
        />
        {high && (
          <Cap
            dir={GEO_DIR}
            reach={ORBITS.high.reach}
            color={customer === "tv" && finished && shown?.served ? palette.ok : palette.signal}
            strong={customer === "tv" && finished}
          />
        )}

        {/* Low orbit. The farm's plan gets its own ring, with exactly the satellites the learner chose. */}
        {farmRing ? (
          <FarmRing count={ringCount} minute={minute} serving={serving} kit={kit} palette={palette} onPick={() => onOrbit("low")} onHover={hoverLeo} />
        ) : (
          PLANES.map((p, i) => (
            <LeoPlane
              key={i}
              {...p}
              kit={kit}
              palette={palette}
              lit={plan.orbit === "low"}
              reducedMotion={reducedMotion}
              onPick={() => onOrbit("low")}
              onHover={hoverLeo}
            />
          ))
        )}

        {/* The satellite over the ship, with what it can reach. */}
        {shipLow && (
          <>
            <LeoSat kit={kit} position={SHIP_SAT} scale={1.3} lit relay={shown?.verdict === "ship-laser"} onPick={() => onOrbit("low")} onHover={hoverLeo} />
            <Cap dir={SHIP_DIR} reach={ORBITS.low.reach} color={shown?.verdict === "ship-stranded" && finished ? palette.danger : palette.signal} strong />
          </>
        )}
        {shown?.verdict === "ship-laser" &&
          path?.slice(2, -1).map((p, i) => <LeoSat key={i} kit={kit} position={p as V3} scale={1.3} lit relay onPick={() => onOrbit("low")} onHover={hoverLeo} />)}

        {/* One low satellite over the TV channel, and the small patch it serves. */}
        {tvLow && (
          <>
            <LeoSat kit={kit} position={TV_SAT} scale={1.3} lit onPick={() => onOrbit("low")} onHover={hoverLeo} />
            <Cap dir={TV_DIR} reach={ORBITS.low.reach} color={finished && shown?.verdict === "tv-low" ? palette.danger : palette.signal} strong />
          </>
        )}

        <HomeSite {...site("farm")} />
        <ShipSite {...site("ship")} />
        <StudioSite {...site("tv")} />
        <GroundSite
          kit={kit}
          position={AT.station}
          palette={palette}
          picked={stationOpen}
          hot={hovered === "station"}
          tone={stationTone}
          pulse={false}
          reducedMotion={reducedMotion}
          onPick={onStation}
          onHover={(on) => onHover(on ? "station" : null)}
        />

        {farmLink && <Signal legs={farmLink} t={1} kit={kit} />}
        {legs && <Signal legs={legs} t={t} kit={kit} />}
        {head && (
          <group position={head}>
            <mesh geometry={kit.sphere} material={kit.pulse} scale={0.075} />
            <mesh geometry={kit.sphere} material={kit.haloHot} scale={0.2} />
          </group>
        )}
      </group>
    </Stage3D>
  );
}

/** The signal's path so far: radio up and down, and laser links between satellites. */
function Signal({ legs, t, kit }: { legs: Leg[]; t: number; kit: SatKit }) {
  return (
    <>
      {legs.map((leg, i) => {
        const f = t >= 1 ? 1 : Math.min(1, Math.max(0, (t - leg.from) / (leg.to - leg.from)));
        if (f <= 0) return null;
        const length = leg.len * f;
        return leg.laser ? (
          <mesh key={i} geometry={kit.rod} material={kit.laserBeam} position={leg.at} quaternion={leg.quat} scale={[0.026, length, 0.026]} />
        ) : (
          <group key={i} position={leg.at} quaternion={leg.quat}>
            <mesh geometry={kit.rod} material={kit.radio} scale={[0.04, length, 0.04]} />
            <mesh geometry={kit.rod} material={kit.radioSheath} scale={[0.15, length, 0.15]} />
          </group>
        );
      })}
    </>
  );
}

/**
 * The patch of ground one satellite can serve: every place that sees it at
 * least MIN_ELEVATION_DEG above the horizon. Drawn as a glow with a bright
 * edge, just above the clouds.
 */
function Cap({ dir, reach, color, strong }: { dir: V3; reach: number; color: string; strong: boolean }) {
  const r = R_EARTH * 1.016;
  const quat = useMemo(() => new THREE.Quaternion().setFromUnitVectors(UP, new THREE.Vector3(...dir).normalize()), [dir]);
  const geometry = useMemo(() => new THREE.SphereGeometry(r, 48, Math.max(4, Math.round(reach / 6)), 0, Math.PI * 2, 0, reach * RAD), [r, reach]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const edge = useMemo(
    () =>
      Array.from({ length: 65 }, (_, i) => {
        const a = (i / 64) * Math.PI * 2;
        const s = Math.sin(reach * RAD) * r;
        return [Math.cos(a) * s, Math.cos(reach * RAD) * r, Math.sin(a) * s] as V3;
      }),
    [r, reach]
  );
  return (
    <group quaternion={quat}>
      <mesh geometry={geometry}>
        <meshBasicMaterial color={color} transparent opacity={strong ? 0.2 : 0.1} depthWrite={false} toneMapped={false} />
      </mesh>
      <Line points={edge} color={color} lineWidth={strong ? 1.8 : 1} transparent opacity={strong ? 0.95 : 0.5} />
    </group>
  );
}

/**
 * The farm's ring: exactly as many satellites as the learner chose, evenly
 * spaced on one orbit that passes over the farm, each with the patch it
 * serves. `minute` turns them along the orbit at their real speed.
 */
function FarmRing({
  count,
  minute,
  serving,
  kit,
  palette,
  onPick,
  onHover,
}: {
  count: number;
  minute: number;
  serving: number | null;
  kit: SatKit;
  palette: ScenePalette;
  onPick: () => void;
  onHover: (at: V3 | null) => void;
}) {
  const ring = useMemo(() => Array.from({ length: 129 }, (_, i) => FARM_RING.at((i / 128) * 360, R_LEO)), []);
  return (
    <>
      <Line points={ring} color={palette.signal} lineWidth={1.6} dashed dashSize={0.2} gapSize={0.15} transparent opacity={0.9} />
      {Array.from({ length: count }, (_, k) => {
        const q = new THREE.Quaternion().setFromAxisAngle(FARM_AXIS, ringAngle(k, count, minute) * RAD);
        return (
          <group key={k} quaternion={q}>
            <LeoSat kit={kit} position={FARM_SAT} lit relay={serving === k} onPick={onPick} onHover={onHover} />
            <Cap dir={FARM_RING.f} reach={ORBITS.low.reach} color={serving === k ? palette.ok : palette.signal} strong={serving === k} />
          </group>
        );
      })}
    </>
  );
}

function Graticule({ color }: { color: string }) {
  const lines = useMemo(() => {
    const out: [number, number, number][][] = [];
    for (let lat = -60; lat <= 60; lat += 30) {
      out.push(Array.from({ length: 97 }, (_, i) => latLon(lat, (i / 96) * 360, R_EARTH * 1.004)));
    }
    for (let lon = 0; lon < 360; lon += 30) {
      out.push(Array.from({ length: 49 }, (_, i) => latLon(-90 + (i / 48) * 180, lon, R_EARTH * 1.004)));
    }
    return out;
  }, []);
  return (
    <>
      {lines.map((pts, i) => (
        <Line key={i} points={pts} color={color} lineWidth={0.5} transparent opacity={0.12} />
      ))}
    </>
  );
}

function OrbitRing({ radius, color, strong }: { radius: number; color: string; strong: boolean }) {
  const points = useMemo(
    () =>
      Array.from({ length: 129 }, (_, i) => {
        const a = (i / 128) * Math.PI * 2;
        return [Math.cos(a) * radius, 0, Math.sin(a) * radius] as [number, number, number];
      }),
    [radius]
  );
  return <Line points={points} color={color} lineWidth={strong ? 1.6 : 1} dashed dashSize={0.2} gapSize={0.15} transparent opacity={strong ? 0.9 : 1} />;
}

/** One ring of low-orbit satellites. The ring slows to a stop while one of its satellites is under the pointer, so it's easy to tap. */
function LeoPlane({
  tilt,
  spin,
  speed,
  kit,
  palette,
  lit,
  reducedMotion,
  onPick,
  onHover,
}: {
  tilt: number;
  spin: number;
  speed: number;
  kit: SatKit;
  palette: ScenePalette;
  lit: boolean;
  reducedMotion: boolean;
  onPick: () => void;
  onHover: (at: V3 | null) => void;
}) {
  const ring = useRef<THREE.Group>(null);
  const pace = useRef(1);
  const [held, setHeld] = useState(false);
  useFrame((_, delta) => {
    const g = ring.current;
    if (reducedMotion || !g) return;
    pace.current += ((held ? 0 : 1) - pace.current) * Math.min(1, delta * 9);
    g.rotation.y += delta * speed * pace.current;
  });
  const spots = useMemo(
    () =>
      Array.from({ length: SATS_PER_PLANE }, (_, i) => {
        const a = (i / SATS_PER_PLANE) * Math.PI * 2;
        return [Math.cos(a) * R_LEO, 0, Math.sin(a) * R_LEO] as V3;
      }),
    []
  );
  return (
    <group rotation={[tilt, spin, 0]}>
      <OrbitRing radius={R_LEO} color={lit ? palette.signal : palette.line} strong={lit} />
      <group ref={ring}>
        {spots.map((p, i) => (
          <LeoSat
            key={i}
            kit={kit}
            position={p}
            lit={lit}
            onPick={onPick}
            onHover={(at) => {
              setHeld(at !== null);
              onHover(at);
            }}
          />
        ))}
      </group>
    </group>
  );
}
