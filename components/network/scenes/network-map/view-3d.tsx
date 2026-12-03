"use client";

// The network map in 3D: a cutaway of the building with real equipment.
// The provider's line comes in underground from the utility box (yellow
// fiber for a business, black coax for a home), the business gear lives in a
// rack, Ethernet runs along the floor to shelf switches and up to a ceiling
// cable tray for the access point, and every endpoint is furnished for the
// kind of place it is. Cut a cable and it shows the break; anything behind it
// goes dark. Select a device and its path back to the internet lights up in
// the signal color, through every box its data passes.
//
// Cables are thin, so each one has a wide tap area around it that is never
// drawn. When several of those overlap, the tap goes to the cable whose centre
// line is closest to the pointer, and a box under the pointer always wins.

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Line, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { Pill3D, Stage3D, type SceneLabel } from "../stage-3d";
import {
  AccessPoint,
  CABLE,
  CableTube,
  DeskSwitch,
  Endpoint,
  HomeRouter,
  InternetGlobe,
  M,
  Modem,
  Packets,
  RackCabinet,
  RackUnit,
  UtilityBox,
  glow,
  seedOf,
  type V3,
} from "../kit";
import type { ScenePalette } from "../theme";
import { COPY } from "./copy";
import { nodeName, type MapGraph, type MapLink, type MapNode } from "./model";
import { Building, CableTray } from "./room";
import type { MapViewProps } from "./view-flat";

const RACK_KINDS = new Set(["modem", "firewall", "router", "core"]);
const FLOOR = 0.04;
const TABLE_TOP = 0.45;

function setCursor(on: boolean) {
  document.body.style.cursor = on ? "pointer" : "";
}

/** A drag to turn the camera isn't a tap: the pointer moved more than a few pixels between press and release. */
const isTap = (e: ThreeEvent<MouseEvent>) => e.delta <= 6;

interface HoverLink {
  id: string;
  at: V3;
}

/* ----------------------------------------------------------------------------
 * Tap areas
 * ------------------------------------------------------------------------- */

/** About how far from a cable, in screen pixels, a tap still counts as on it. */
const TAP_PX = 20;
/** The tap area's radius in scene units: never thinner or fatter than this, however far the camera is. */
const TAP_MIN = 0.3;
const TAP_MAX = 1.1;

/** What a cable's tap area carries, so whichever area the pointer hits first can find the closest cable. */
type CableTap = {
  linkId: string;
  /** Points along the cable's centre line. */
  samples: THREE.Vector3[];
  /** Where the cable's hover label goes. */
  at: V3;
};

/** Marks the group a box's pointer handlers sit on. */
const NODE_TAP = { nodeTap: true };

/**
 * The cable the pointer is on: of every cable tap area under it, the one
 * whose centre line passes closest. Null when a box is under the pointer
 * too, because the box wins, as it does in the diagram.
 */
function cableUnder(e: ThreeEvent<MouseEvent> | ThreeEvent<PointerEvent>): CableTap | null {
  let best: CableTap | null = null;
  let bestD = Infinity;
  for (const hit of e.intersections) {
    const data = hit.eventObject.userData as Partial<CableTap> & { nodeTap?: boolean };
    if (data.nodeTap) return null;
    if (!data.linkId || !data.samples || !data.at) continue;
    for (const p of data.samples) {
      const d = e.ray.distanceSqToPoint(p);
      if (d < bestD) {
        bestD = d;
        best = data as CableTap;
      }
    }
  }
  return best;
}

/**
 * Keeps the cables' tap areas about a fingertip wide on screen: works out the
 * radius from how far the camera is and how tall the stage is, in steps, so
 * the areas are only rebuilt when the zoom or the screen really changes.
 */
function TapRoom({ target, onChange }: { target: THREE.Vector3; onChange: (radius: number) => void }) {
  const size = useThree((s) => s.size);
  const last = useRef(0);
  useFrame(({ camera, controls }) => {
    const fov = (camera as THREE.PerspectiveCamera).fov ?? 38;
    // Measured to where the camera is really looking (the stage's orbit
    // controls), or to the layout's own look-at point before those exist.
    const lookAt = (controls as { target?: THREE.Vector3 } | null)?.target ?? target;
    const distance = camera.position.distanceTo(lookAt);
    const pxPerUnit = size.height / (2 * distance * Math.tan((fov * Math.PI) / 360));
    const radius = Math.min(TAP_MAX, Math.max(TAP_MIN, Math.round((TAP_PX / pxPerUnit) * 10) / 10));
    if (radius !== last.current) {
      last.current = radius;
      onChange(radius);
    }
  });
  return null;
}

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Where the camera looks, for each layout. */
const LOOK_AT: Record<"home" | "business", [number, number, number]> = {
  home: [-1.2, 0.4, -0.4],
  business: [-1.6, 0.6, 0],
};
const LOOK_AT_POINT = { home: v(...LOOK_AT.home), business: v(...LOOK_AT.business) };

/* ----------------------------------------------------------------------------
 * Where things sit and where cables attach
 * ------------------------------------------------------------------------- */

/** Where a node's model is drawn. Home gear sits on a side table. */
function placeOf(node: MapNode, home: boolean): V3 {
  const [x, y, z] = node.pos;
  if (home && (node.kind === "modem" || node.kind === "homerouter")) return [x, TABLE_TOP, z];
  if (node.kind === "isp") return [x, 0, z];
  if (node.kind === "device" && !node.wireless) return [x, 0, z];
  if (node.kind === "device" && node.wireless && node.icon === "speaker") return [x, 0, z];
  return [x, y, z];
}

/** The socket a cable plugs into, given which way the cable is headed. */
function socket(node: MapNode, home: boolean, toward: THREE.Vector3): THREE.Vector3 {
  const [x, y, z] = placeOf(node, home);
  switch (node.kind) {
    case "internet":
      return v(x + 0.7, y - 0.7, z);
    case "isp":
      return v(x + 0.15, 1.0, z - 0.23);
    case "modem":
      return home ? v(x + 0.17, y + 0.25, z) : v(x + 0.45, y, z + 0.47);
    case "firewall":
    case "router":
    case "core":
      return v(x + 0.45, y, z + 0.47);
    case "homerouter":
      return v(x, y + 0.12, z - 0.33);
    case "switch":
      return v(x + (toward.x > x ? 0.2 : -0.2), y - 0.02, z + 0.22);
    case "ap":
      return v(x, y + 0.42, z);
    default: {
      if (node.wireless) return node.icon === "speaker" ? v(x, 0.95, z) : v(x, y, z);
      const side = toward.z > z ? 1 : -1;
      return v(x, 0.22, z + side * 0.28);
    }
  }
}

/** Adds points just before and after each bend, so cables turn tight corners like real runs instead of bowing. */
function squared(pts: THREE.Vector3[], r = 0.14): THREE.Vector3[] {
  if (pts.length < 3) return pts;
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i];
    const a = pts[i - 1];
    const b = pts[i + 1];
    const da = p.distanceTo(a);
    const db = p.distanceTo(b);
    if (da > r * 2.5) out.push(p.clone().lerp(a, r / da));
    out.push(p);
    if (db > r * 2.5) out.push(p.clone().lerp(b, r / db));
  }
  out.push(pts[pts.length - 1]);
  return out;
}

/** A cable's route, so it lies on the floor or runs along the ceiling tray like a real install. */
function cableRoute(link: MapLink, a: MapNode, b: MapNode, graph: MapGraph): THREE.Vector3[] {
  const home = graph.layout === "home";
  const A0 = v(...placeOf(a, home));
  const B0 = v(...placeOf(b, home));
  const A = socket(a, home, B0);
  const B = socket(b, home, A0);
  const jitter = (seedOf(link.id) - 0.5) * 0.16;

  // The backbone: from the internet down to the utility box.
  if (a.kind === "internet") {
    const mid = A.clone().lerp(B, 0.5);
    mid.y += 0.8;
    return [A, mid, B];
  }

  // The provider's line: down into the ground, under the wall, up into the modem.
  if (a.kind === "isp") {
    const wallX = graph.floor.center[0] - graph.floor.size[0] / 2;
    const rise = home ? v(B.x + 0.45, B.y - 0.15, B.z) : v(B.x + 0.6, B.y * 0.5, B.z + 0.5);
    return [A, v(A.x, 0.6, A.z - 0.05), v(A.x + 0.3, 0.02, A.z), v(wallX + 0.3, FLOOR, B.z + 0.6), v(B.x + 0.6, FLOOR, B.z + 0.6), rise, B];
  }

  // Patch cables between units in the rack loop out in front of it.
  if (RACK_KINDS.has(a.kind) && RACK_KINDS.has(b.kind)) {
    const mid = A.clone().lerp(B, 0.5);
    return [A, v(A.x + 0.12, A.y, A.z + 0.14), v(mid.x + 0.2, mid.y, mid.z + 0.22), v(B.x + 0.12, B.y, B.z + 0.14), B];
  }

  // To the ceiling access point: up the rack, along the tray, down to the AP.
  if (b.kind === "ap") {
    const tray = B.y + 0.02;
    return [A, v(A.x + 0.2, A.y, A.z + 0.15), v(A.x + 0.25, tray, A.z + 0.2), v(B.x, tray, A.z + 0.2 + jitter), v(B.x, tray, B.z), B];
  }

  // Everything else runs along the floor: down, across, along, up.
  const fromRack = RACK_KINDS.has(a.kind);
  const pts = [A];
  if (fromRack) pts.push(v(A.x + 0.1, A.y, A.z + 0.25), v(A.x + 0.1, FLOOR, A.z + 0.35));
  else pts.push(v(A.x, FLOOR, A.z + (B.z > A.z ? 0.1 : -0.1)));
  const corner = fromRack ? v(A.x + 0.1 + jitter, FLOOR, B.z + (B.z > A.z ? -0.6 : 0.6)) : v(B.x + jitter * 0.3, FLOOR, A.z + (B.z > A.z ? 0.45 : -0.45) + jitter);
  pts.push(corner);
  if (fromRack) pts.push(v(B.x + (B.x > A.x ? -0.6 : 0.6), FLOOR, B.z + (B.z > A.z ? -0.6 : 0.6)));
  pts.push(v(B.x, FLOOR, B.z + (A.z > B.z ? 0.15 : -0.15)), B);
  return pts;
}

/* ----------------------------------------------------------------------------
 * The scene
 * ------------------------------------------------------------------------- */

export default function NetworkMap3D(props: MapViewProps) {
  const { graph, palette, brand, onSelect, online, selected, trace, cut, challengeReady, reducedMotion } = props;
  const byId = useMemo(() => new Map(graph.nodes.map((n) => [n.id, n])), [graph]);
  const [hovered, setHovered] = useState<string | null>(null);
  const [hoverLink, setHoverLink] = useState<HoverLink | null>(null);
  const [tapRadius, setTapRadius] = useState(TAP_MIN);
  // The pointer cursor follows whatever is hovered, a box or a cable.
  const pointing = !!hovered || !!hoverLink;
  useEffect(() => {
    setCursor(pointing);
    return () => setCursor(false);
  }, [pointing]);
  /**
   * The cable under the pointer, from whichever tap area reported it, or none.
   * Leaving any tap area clears it; if the pointer is still inside another
   * one, that area reports again in the same pointer move.
   */
  const hoverCable = (tap: CableTap | null) =>
    setHoverLink((h) => (tap ? (h?.id === tap.linkId ? h : { id: tap.linkId, at: tap.at }) : null));
  // The traced path stays lit up to the first link drawn as cut.
  const traced = new Set<string>();
  if (trace) {
    for (const id of trace.links) {
      if (cut.has(id)) break;
      traced.add(id);
    }
  }
  const hoveredLink = hoverLink ? graph.links.find((l) => l.id === hoverLink.id) : undefined;
  const home = graph.layout === "home";
  const [fw, fd] = graph.floor.size;
  const [fx, , fz] = graph.floor.center;
  const rack = graph.nodes.find((n) => n.kind === "core");

  const labels: SceneLabel[] = [
    {
      id: "sign",
      position: [fx - fw / 2 + 2.6, 0.45, fz + fd / 2 + 0.1],
      content: (
        <span
          className="flex items-center gap-2 whitespace-nowrap rounded-md px-3 py-1.5"
          style={{ background: "rgba(0,0,0,0.7)", borderLeft: `4px solid ${brand.primary}` }}
        >
          {brand.logoUrl && !home && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={brand.logoUrl} alt="" style={{ height: 22, width: "auto" }} />
          )}
          <span style={{ fontFamily: brand.font, color: brand.isSponsor ? brand.primary : palette.text, fontWeight: 800, fontSize: 17 }}>
            {graph.place}
          </span>
        </span>
      ),
    },
    ...graph.zones.map((z) => ({
      id: `zone-${z.name}`,
      position: [z.center[0] - z.size[0] / 2 + 1.1, 0.05, z.center[2] - z.size[1] / 2 + 0.3],
      content: (
        <span className="whitespace-nowrap text-[11px] font-semibold" style={{ color: palette.muted }}>
          {z.name}
        </span>
      ),
    })),
    ...graph.nodes
      .filter((n) => {
        const live = !challengeReady && online.has(n.id);
        // At home every device carries its name, so the TV can be told from
        // the laptop without tapping. A business has too many devices for
        // that: theirs show on hover, when selected, and when they go dark.
        return n.kind !== "device" || home || hovered === n.id || selected === n.id || (!live && !challengeReady);
      })
      .map((n) => {
        const live = challengeReady || online.has(n.id);
        const inRack = RACK_KINDS.has(n.kind) && !home;
        const [x, y, z] = placeOf(n, home);
        const dy =
          n.kind === "device"
            ? n.wireless && n.icon !== "speaker"
              ? 0.6
              : 1.55
            : inRack
              ? 0
              : n.kind === "ap"
                ? -0.45
                : n.kind === "isp"
                  ? 1.55
                  : n.kind === "internet"
                    ? 1.5
                    : n.kind === "switch"
                      ? 0.45
                      : 1.05;
        return {
          id: `node-${n.id}`,
          // Rack labels alternate sides so four stacked units stay readable.
          position: [x + (inRack ? (["modem", "router"].includes(n.kind) ? 1.4 : -1.4) : 0), y + dy, z],
          content: (
            <Pill3D
              color={live ? palette.text : palette.danger}
              border={selected === n.id ? palette.signal : hovered === n.id ? palette.text : undefined}
              size={n.kind === "device" ? 10 : 11}
            >
              {n.label}
            </Pill3D>
          ),
        };
      }),
    ...(hoverLink && hoveredLink
      ? [
          {
            id: "link-hover",
            position: [hoverLink.at[0], hoverLink.at[1] + 0.35, hoverLink.at[2]],
            content: (
              <Pill3D color={palette.text} border={palette.signal} size={10}>
                {(hoveredLink.wireless ? COPY.links.wifi3d : COPY.links.cable3d)(
                  nodeName(byId.get(hoveredLink.from)!),
                  nodeName(byId.get(hoveredLink.to)!)
                )}
              </Pill3D>
            ),
          },
        ]
      : []),
  ];

  return (
    <Stage3D
      palette={palette}
      label={graph.title}
      camera={home ? [1, 9.5, 12.5] : [1.5, 12, 15.5]}
      target={home ? LOOK_AT.home : LOOK_AT.business}
      minDistance={7}
      maxDistance={30}
      labels={labels}
      onMiss={() => onSelect(null)}
      shadow={{ y: 0, size: home ? 26 : 34, opacity: 0.5 }}
    >
      <TapRoom target={home ? LOOK_AT_POINT.home : LOOK_AT_POINT.business} onChange={setTapRadius} />
      <Building graph={graph} accent={brand.primary} />

      {!home && rack && (
        <group position={[rack.pos[0], 0, rack.pos[2]]}>
          <RackCabinet accent={brand.primary} />
          {/* Patch panels fill the gaps between the active gear, as in a real rack */}
          {[0.55, 1.01, 1.47, 1.95].map((y) => (
            <group key={y} position={[0, y, 0.05]}>
              <RackUnit kind="patch" live palette={palette} accent={brand.primary} reducedMotion={reducedMotion} />
            </group>
          ))}
        </group>
      )}

      {!home && rack && <CableTray graph={graph} />}

      {graph.links.map((l) => (
        <Link3D
          key={l.id}
          link={l}
          a={byId.get(l.from)!}
          b={byId.get(l.to)!}
          {...props}
          traced={traced.has(l.id)}
          hovered={hoverLink?.id === l.id}
          tapRadius={tapRadius}
          onHoverCable={hoverCable}
        />
      ))}
      {graph.nodes.map((n) => (
        <Node3D key={n.id} node={n} {...props} hovered={hovered === n.id} onHover={setHovered} />
      ))}
    </Stage3D>
  );
}

/* ----------------------------------------------------------------------------
 * Cables
 * ------------------------------------------------------------------------- */

function Link3D({
  link,
  a,
  b,
  graph,
  palette,
  brand,
  online,
  cut,
  revealLink,
  fixedLink,
  reducedMotion,
  challengeReady,
  onLink,
  traced,
  hovered,
  tapRadius,
  onHoverCable,
}: MapViewProps & {
  link: MapLink;
  a: MapNode;
  b: MapNode;
  /** On the path from the internet to the selected box. */
  traced: boolean;
  hovered: boolean;
  /** How far around the cable a tap still lands on it, in scene units. */
  tapRadius: number;
  onHoverCable: (tap: CableTap | null) => void;
}) {
  const points = useMemo(() => {
    const raw = cableRoute(link, a, b, graph);
    return a.kind === "internet" || link.wireless ? raw : squared(raw);
  }, [link, a, b, graph]);
  const curve = useMemo(() => new THREE.CatmullRomCurve3(points, false, "centripetal"), [points]);
  const wavePoints = useMemo(() => {
    if (!link.wireless) return [];
    const A = points[0];
    const B = points[points.length - 1];
    const mid = A.clone().lerp(B, 0.5);
    mid.y += 0.5;
    return new THREE.QuadraticBezierCurve3(A, mid, B).getPoints(32);
  }, [link.wireless, points]);
  const waveCurve = useMemo(() => (wavePoints.length ? new THREE.CatmullRomCurve3(wavePoints) : null), [wavePoints]);
  // The tap area: a tube much fatter than the cable, around the line as it's drawn. Never rendered.
  const hit = useMemo(() => new THREE.TubeGeometry(waveCurve ?? curve, 40, tapRadius, 6, false), [curve, waveCurve, tapRadius]);
  useEffect(() => () => hit.dispose(), [hit]);

  const isCut = cut.has(link.id);
  // Links run away from the internet, so a cable looks live whenever its
  // upstream end is online and it isn't drawn as broken. That keeps a hidden
  // break in the challenge looking like every healthy cable.
  const live = !challengeReady && online.has(a.id) && !isCut;
  const reveal = revealLink === link.id;
  const fixed = fixedLink === link.id;
  const jacket = link.fiber ? CABLE.fiber : link.coax ? CABLE.coax : CABLE.ethernet;
  const color = reveal ? palette.danger : live || challengeReady ? jacket : CABLE.ethernetDead;
  const cutAt = useMemo(() => curve.getPointAt(0.5), [curve]);
  const tap = useMemo<CableTap>(() => {
    const line = waveCurve ?? curve;
    const p = line.getPointAt(0.5);
    return { linkId: link.id, samples: line.getSpacedPoints(48), at: [p.x, p.y, p.z] };
  }, [link.id, curve, waveCurve]);

  return (
    <group>
      {link.wireless ? (
        <Line
          points={wavePoints}
          color={isCut || reveal ? palette.danger : traced || live ? palette.signal : palette.line}
          lineWidth={hovered || traced ? 3 : 1.5}
          dashed
          dashSize={0.18}
          gapSize={0.14}
          transparent
          opacity={hovered || traced ? 1 : live || isCut || reveal ? 0.9 : 0.4}
        />
      ) : (
        // Hovered cables brighten their jacket; the tube itself never changes shape.
        <CableTube
          points={points}
          color={color}
          radius={link.fiber ? 0.03 : link.coax ? 0.045 : 0.035}
          cut={isCut}
          glow={hovered ? 0.75 : live ? 0.18 : 0}
        />
      )}
      {traced && !link.wireless && <Sleeve curve={curve} color={palette.signal} opacity={0.4} packets={!reducedMotion} />}
      {/* A faint sleeve on hover too, so even a black coax line visibly lights up */}
      {hovered && !traced && !link.wireless && <Sleeve curve={curve} color={palette.text} opacity={0.2} packets={false} />}
      {traced && link.wireless && waveCurve && !reducedMotion && (
        <Packets curve={waveCurve} color={palette.signal} count={4} speed={0.4} seed={seedOf(link.id)} size={0.07} />
      )}
      {/* Not visible, so it's never drawn (the floor-shadow pass would turn a see-through mesh into a dark smear), but it still catches the pointer. */}
      <mesh
        geometry={hit}
        visible={false}
        userData={tap}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          if (!isTap(e)) return;
          const under = cableUnder(e);
          // A box is under the pointer too: leave the tap for the box.
          if (!under) return;
          e.stopPropagation();
          onLink(under.linkId);
        }}
        onPointerMove={(e: ThreeEvent<PointerEvent>) => {
          const under = cableUnder(e);
          // Stop first: it ends the hover on tap areas behind this one, and
          // their "out" must not clear the cable set on the next line.
          if (under) e.stopPropagation();
          onHoverCable(under);
        }}
        onPointerOut={() => onHoverCable(null)}
      />
      {live && !traced && !reducedMotion && (
        <Packets
          curve={waveCurve ?? curve}
          color={link.wireless ? palette.signal : brand.accent}
          count={link.fiber ? 3 : 2}
          speed={link.wireless ? 0.32 : 0.22}
          seed={seedOf(link.id)}
          size={0.06}
        />
      )}
      {(isCut || reveal) && !link.wireless && (
        <group position={cutAt}>
          <mesh>
            <sphereGeometry args={[0.12, 16, 16]} />
            <meshBasicMaterial color={palette.danger} toneMapped={false} />
          </mesh>
          <Spark color={palette.danger} reducedMotion={reducedMotion} />
        </group>
      )}
      {/* The repaired link, marked so the member can see which one it was */}
      {fixed && (
        <mesh position={cutAt}>
          <sphereGeometry args={[0.1, 16, 16]} />
          <meshBasicMaterial color={palette.ok} toneMapped={false} />
        </mesh>
      )}
    </group>
  );
}

/**
 * A glowing sleeve over a cable: the traced path (with light running toward
 * the device) or a hovered cable.
 */
function Sleeve({ curve, color, opacity, packets }: { curve: THREE.Curve<THREE.Vector3>; color: string; opacity: number; packets: boolean }) {
  const geo = useMemo(() => new THREE.TubeGeometry(curve, 96, 0.062, 10, false), [curve]);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <>
      <mesh geometry={geo}>
        <meshBasicMaterial color={glow(color, 1.5)} toneMapped={false} transparent opacity={opacity} depthWrite={false} />
      </mesh>
      {packets && <Packets curve={curve} color={color} count={4} speed={0.4} size={0.07} />}
    </>
  );
}

function Spark({ color, reducedMotion }: { color: string; reducedMotion: boolean }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!ref.current || reducedMotion) return;
    const t = (clock.getElapsedTime() * 1.2) % 1;
    ref.current.scale.setScalar(1 + t * 2.5);
    (ref.current.material as THREE.MeshBasicMaterial).opacity = 0.6 * (1 - t);
  });
  return (
    <mesh ref={ref} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[0.14, 0.18, 32]} />
      <meshBasicMaterial color={color} transparent opacity={0.5} toneMapped={false} side={THREE.DoubleSide} />
    </mesh>
  );
}

/* ----------------------------------------------------------------------------
 * Nodes
 * ------------------------------------------------------------------------- */

function Node3D({
  node,
  graph,
  palette,
  brand,
  online,
  selected,
  hintNode,
  challengeReady,
  reducedMotion,
  onSelect,
  hovered,
  onHover,
}: MapViewProps & { node: MapNode; hovered: boolean; onHover: (id: string | null) => void }) {
  const home = graph.layout === "home";
  const live = !challengeReady && online.has(node.id);
  const isSel = selected === node.id;
  const [x, y, z] = placeOf(node, home);

  const handlers = {
    onClick: (e: ThreeEvent<MouseEvent>) => {
      if (!isTap(e)) return;
      e.stopPropagation();
      onSelect(isSel ? null : node.id);
    },
    onPointerOver: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      onHover(node.id);
    },
    onPointerOut: () => onHover(null),
  };

  const screen = brand.accent;
  let body: React.ReactNode = null;
  let hit: { size: V3; at: V3 } = { size: [1.1, 1.2, 1.0], at: [0, 0.6, 0] };
  switch (node.kind) {
    case "internet":
      body = <InternetGlobe palette={palette} reducedMotion={reducedMotion} radius={1.0} />;
      hit = { size: [2.2, 2.2, 2.2], at: [0, 0, 0] };
      break;
    case "isp":
      body = <UtilityBox live={live} palette={palette} />;
      hit = { size: [0.9, 1.4, 0.8], at: [0, 0.7, 0] };
      break;
    case "modem":
      body = home ? <Modem live={live} palette={palette} reducedMotion={reducedMotion} /> : <RackUnit kind="modem" live={live} palette={palette} accent={brand.primary} reducedMotion={reducedMotion} />;
      hit = home ? { size: [0.6, 0.9, 0.8], at: [0, 0.4, 0] } : { size: [1.3, 0.4, 1.0], at: [0, 0, 0] };
      break;
    case "firewall":
    case "router":
    case "core":
      body = <RackUnit kind={node.kind} live={live} palette={palette} accent={brand.primary} reducedMotion={reducedMotion} />;
      hit = { size: [1.3, 0.4, 1.0], at: [0, 0, 0] };
      break;
    case "homerouter":
      body = (
        <>
          <HomeRouter live={live} palette={palette} accent={brand.primary} reducedMotion={reducedMotion} />
          {live && <Ripples color={palette.signal} y={0.9} reducedMotion={reducedMotion} />}
        </>
      );
      hit = { size: [1.2, 1.0, 0.9], at: [0, 0.4, 0] };
      break;
    case "switch": {
      const lit = graph.links.filter((l) => l.from === node.id && online.has(l.to)).length;
      body = <DeskSwitch live={live} lit={lit} palette={palette} accent={brand.primary} reducedMotion={reducedMotion} />;
      hit = { size: [1.1, 0.6, 0.7], at: [0, -0.1, 0] };
      break;
    }
    case "ap":
      body = (
        <>
          <AccessPoint live={live} palette={palette} />
          {live && <Ripples color={palette.signal} y={-0.12} reducedMotion={reducedMotion} />}
        </>
      );
      hit = { size: [1.1, 0.6, 1.1], at: [0, 0.1, 0] };
      break;
    case "device":
      body = <DeviceBody node={node} live={live} screen={screen} palette={palette} reducedMotion={reducedMotion} />;
      hit = node.wireless && node.icon !== "speaker" ? { size: [0.9, 0.9, 0.6], at: [0, 0, 0] } : { size: [1.3, 1.6, 1.0], at: [0, 0.7, 0] };
      break;
  }

  const ringY = node.kind === "ap" || node.kind === "internet" || (node.wireless && node.icon !== "speaker") ? -0.55 : -y + 0.03;
  return (
    <group position={[x, y, z]}>
      {home && (node.kind === "modem" || node.kind === "homerouter") && <SideTable />}
      <group {...handlers} userData={NODE_TAP}>
        {body}
        {/* The box's tap area. Not visible, so it casts no shadow on the floor. */}
        <mesh position={hit.at} visible={false}>
          <boxGeometry args={hit.size} />
        </mesh>
      </group>
      {(isSel || hintNode === node.id) && <Ring y={ringY} color={palette.signal} pulse={hintNode === node.id && !reducedMotion} />}
      {hovered && !isSel && hintNode !== node.id && <Ring y={ringY} color={palette.text} pulse={false} opacity={0.55} />}
    </group>
  );
}

function SideTable() {
  return (
    <group position={[0, -TABLE_TOP, 0]}>
      <RoundedBox args={[1.5, 0.05, 0.9]} radius={0.015} position={[0, TABLE_TOP - 0.025, 0]}>
        <meshStandardMaterial {...M.wood} />
      </RoundedBox>
      {[
        [-0.68, -0.38],
        [0.68, -0.38],
        [-0.68, 0.38],
        [0.68, 0.38],
      ].map(([px, pz]) => (
        <mesh key={`${px}${pz}`} position={[px, (TABLE_TOP - 0.05) / 2, pz]}>
          <boxGeometry args={[0.05, TABLE_TOP - 0.05, 0.05]} />
          <meshStandardMaterial {...M.darkMetal} />
        </mesh>
      ))}
    </group>
  );
}

function DeviceBody({
  node,
  live,
  screen,
  palette,
  reducedMotion,
}: {
  node: MapNode;
  live: boolean;
  screen: string;
  palette: ScenePalette;
  reducedMotion: boolean;
}) {
  const ref = useRef<THREE.Group>(null);
  const phase = seedOf(node.id) * Math.PI * 2;
  const held = !!node.wireless && node.icon !== "speaker";
  useFrame(({ clock }) => {
    if (!held || reducedMotion || !ref.current) return;
    ref.current.position.y = Math.sin(clock.getElapsedTime() * 1.4 + phase) * 0.05;
    ref.current.rotation.y = Math.sin(clock.getElapsedTime() * 0.6 + phase) * 0.25;
  });
  const kind = node.icon ?? "desk";
  if (node.wireless && kind === "speaker") {
    return (
      <group position={[0, TABLE_TOP, 0]}>
        <SideTable />
        <Endpoint kind="speaker" on={live} color={palette.signal} palette={palette} />
      </group>
    );
  }
  return (
    <group ref={ref} rotation={held ? [-0.25, 0, 0] : undefined}>
      <Endpoint kind={kind} on={live} color={screen} palette={palette} />
    </group>
  );
}

function Ring({ y, color, pulse, opacity = 1 }: { y: number; color: string; pulse: boolean; opacity?: number }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!pulse || !ref.current) return;
    const s = 1 + Math.sin(clock.getElapsedTime() * 4) * 0.15;
    ref.current.scale.set(s, s, s);
  });
  return (
    <mesh ref={ref} position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <torusGeometry args={[0.7, 0.035, 8, 48]} />
      <meshBasicMaterial color={color} toneMapped={false} transparent={opacity < 1} opacity={opacity} />
    </mesh>
  );
}

function Ripples({ color, y, reducedMotion }: { color: string; y: number; reducedMotion: boolean }) {
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  useFrame(({ clock }) => {
    if (reducedMotion) return;
    refs.current.forEach((m, i) => {
      if (!m) return;
      const t = (clock.getElapsedTime() * 0.5 + i / 3) % 1;
      const s = 0.4 + t * 2.2;
      m.scale.set(s, s, s);
      (m.material as THREE.MeshBasicMaterial).opacity = 0.5 * (1 - t);
    });
  });
  return (
    <>
      {[0, 1, 2].map((i) => (
        <mesh key={i} ref={(el) => void (refs.current[i] = el)} position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.5, 0.01, 6, 48]} />
          <meshBasicMaterial color={color} transparent opacity={reducedMotion ? 0.3 : 0.5} toneMapped={false} />
        </mesh>
      ))}
    </>
  );
}
