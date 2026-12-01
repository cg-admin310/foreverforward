"use client";

// Internet from orbit, in 3D: a planet, a shell of low-orbit satellites
// moving around it, one high-orbit satellite parked over the equator, a house
// with a dish and a ground station. Tap a satellite to choose its orbit, tap
// the house to send a signal through it, tap the ground station to read what
// it's for.

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { Line } from "@react-three/drei";
import * as THREE from "three";
import { Pill3D, Stage3D, type SceneLabel } from "../stage-3d";
import type { V3 } from "../kit";
import type { ScenePalette } from "../theme";
import { along } from "../message-journey/model";
import { HOME, ORBITS, R_EARTH, R_GEO, R_LEO, STATION, hops3D, latLon, route3D } from "./model";
import { orbitCopy as copy } from "./copy";
import type { OrbitViewProps } from "./index";
import { Atmosphere, Earth } from "./earth";
import { GeoSat, LeoSat, useSatKit, type SatKit } from "./satellites";
import { GroundSite, HomeSite } from "./ground";

const UP = new THREE.Vector3(0, 1, 0);
const HOME_POINT = latLon(HOME.lat, HOME.lon, 1);
const STATION_POINT = latLon(STATION.lat, STATION.lon, 1);
const HOME_AT = latLon(HOME.lat, HOME.lon, R_EARTH);
const STATION_AT = latLon(STATION.lat, STATION.lon, R_EARTH);
const GEO_AT = latLon(0, 1, R_GEO);
const HOPS = hops3D();

// The scene is tipped -90° around X so high orbit (over the equator) sits
// above the globe on screen. Labels live outside the scene, so tip them too.
const tip = (p: V3): V3 => [p[0], p[2], -p[1]];
/** A label spot: a point in the scene, pushed outward from the planet and tipped. */
function lifted(p: V3, by: number): V3 {
  const len = Math.hypot(p[0], p[1], p[2]);
  const k = (len + by) / len;
  return tip([p[0] * k, p[1] * k, p[2] * k]);
}
const MID_HOP: V3 = [(HOPS[1][0] + HOPS[2][0]) / 2, (HOPS[1][1] + HOPS[2][1]) / 2, (HOPS[1][2] + HOPS[2][2]) / 2];
// The two ground labels sit off to the outside of each site, clear of the
// beams going up and of the satellite that passes overhead.
const LABEL_AT = {
  geo: lifted(GEO_AT, 0.62),
  home: lifted(latLon(HOME.lat, HOME.lon - 22, R_EARTH), 0.3),
  station: lifted(latLon(STATION.lat, STATION.lon + 28, R_EARTH), 0.3),
  hops: lifted(MID_HOP, 0.78),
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
  route,
  t,
  chosen,
  card,
  sent,
  busy,
  hovered,
  palette,
  brand,
  reducedMotion,
  onChoose,
  onSend,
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

  const beam = useMemo(() => (route ? route3D(route) : null), [route]);
  const legs = useMemo(() => (beam ? legsOf(beam) : null), [beam]);
  const head = beam && t < 1 ? (along(beam, t) as V3) : null;

  const hoverLeo = (at: V3 | null) => {
    setLeoAt(at);
    onHover(at ? "low" : null);
  };

  const note = (text: string, color: string) => (
    <span className="mt-0.5 block whitespace-nowrap text-center text-[10px] font-semibold" style={{ color, textShadow: "0 1px 3px rgba(0,0,0,0.95)" }}>
      {text}
    </span>
  );

  const geoNote =
    hovered === "high" && chosen !== "high"
      ? copy.labels.tapToChoose
      : sent.high
        ? copy.labels.shortest(ORBITS.high.shortMs)
        : chosen === "high"
          ? copy.labels.chosen
          : null;

  const labels: SceneLabel[] = [
    {
      id: "geo",
      position: LABEL_AT.geo,
      content: (
        <span className="block text-center">
          <Pill3D color={palette.text} border={chosen === "high" || hovered === "high" ? palette.signal : undefined}>
            {copy.labels.high}
          </Pill3D>
          {geoNote && note(geoNote, palette.signal)}
        </span>
      ),
    },
    {
      id: "home",
      position: LABEL_AT.home,
      content: (
        <span className="block text-center">
          <Pill3D color={palette.text} border={hovered === "home" ? palette.signal : undefined}>
            {copy.labels.home}
          </Pill3D>
          {note(busy ? copy.labels.sending : copy.labels.tapToSend, busy ? palette.muted : palette.signal)}
        </span>
      ),
    },
    {
      id: "station",
      position: LABEL_AT.station,
      content: (
        <span className="block text-center">
          <Pill3D color={palette.text} border={hovered === "station" || card === "station" ? palette.signal : undefined}>
            {copy.labels.station}
          </Pill3D>
          {hovered === "station" && note(copy.labels.whatItDoes, palette.signal)}
        </span>
      ),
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
      content: (
        <span className="block text-center">
          <Pill3D color={palette.text} border={palette.signal}>
            {copy.orbits.low.satellite}
          </Pill3D>
          {note(chosen === "low" ? copy.labels.chosen : copy.labels.tapToChoose, palette.signal)}
        </span>
      ),
    });
  }
  if (route === "low") {
    labels.push({
      id: "laser",
      position: LABEL_AT.hops,
      content: (
        <span className="block text-center">
          <Pill3D color={palette.ok} size={10}>
            {copy.labels.laser}
          </Pill3D>
          {sent.low && t >= 1 && note(copy.labels.shortest(ORBITS.low.shortMs), palette.signal)}
        </span>
      ),
    });
  }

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
        {/* The planet: land, sea, ice, clouds, a day side and a night side, with
            a faint grid on top so it still reads as a diagram. */}
        <Earth radius={R_EARTH * 0.995} home={HOME_POINT} station={STATION_POINT} reducedMotion={reducedMotion} />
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

        <OrbitRing radius={R_GEO} color={chosen === "high" ? palette.signal : palette.line} strong={chosen === "high"} />
        {PLANES.map((p, i) => (
          <LeoPlane
            key={i}
            {...p}
            kit={kit}
            palette={palette}
            lit={chosen === "low"}
            reducedMotion={reducedMotion}
            onPick={() => onChoose("low")}
            onHover={hoverLeo}
          />
        ))}

        <GeoSat
          kit={kit}
          position={GEO_AT}
          lit={chosen === "high"}
          hot={hovered === "high"}
          onPick={() => onChoose("high")}
          onHover={(on) => onHover(on ? "high" : null)}
        />

        <HomeSite
          kit={kit}
          position={HOME_AT}
          palette={palette}
          ready={!busy}
          hot={hovered === "home"}
          reducedMotion={reducedMotion}
          onSend={onSend}
          onHover={(on) => onHover(on ? "home" : null)}
        />
        <GroundSite
          kit={kit}
          position={STATION_AT}
          palette={palette}
          hot={hovered === "station"}
          picked={card === "station"}
          reducedMotion={reducedMotion}
          onPick={onStation}
          onHover={(on) => onHover(on ? "station" : null)}
        />

        {/* The satellites a low-orbit signal hops through, lit in the laser's color. */}
        {route === "low" &&
          HOPS.map((p, i) => <LeoSat key={i} kit={kit} position={p} scale={1.3} lit relay onPick={() => onChoose("low")} onHover={hoverLeo} />)}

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
