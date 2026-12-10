"use client";

// Subnet It in 3D: a LAN party in an event hall. Two rows of gaming rigs on
// white folding tables under a tournament banner, every rig cabled to a
// switch on a network cart with the router beside it. The late rig sits on
// its own table at the front; a guest Wi-Fi stand and one spectator with a
// phone stand off to the right.
//
// The networks show before you read a word: the tournament network
// (192.168.1.x) is a blue patch of floor with blue cables; each rig stands on
// a spot in the colour of the network it's set for (red when it's on another
// one, grey when it lost a clash and has no address); the guest area turns
// green once guests get their own network.
//
// Tap a rig, the router, the switch, the Wi-Fi stand or the guest to pick it.
// While pinging, tap the device to ping: a bright light runs along the cables
// and comes back (a reply), or stops with a red X where the network ends (a
// timeout). Each monitor shows the game lobby when the rig is in, and a red
// "no network" screen when it isn't.

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { Billboard, Line } from "@react-three/drei";
import * as THREE from "three";
import { Pill3D, Stage3D, StageFloor, type SceneLabel } from "../stage-3d";
import { CableTube, glow, type V3 } from "../kit";
import type { ScenePalette } from "../theme";
import { COPY, nameOf } from "./copy";
import { LAN_NET, PREFIX, RIGS, isRig, type Lan, type Network, type NodeId, type RigId } from "./model";
import { deviceStatus, type PingShown, type SubnetViewProps } from "./view-flat";
import { CABLES, CART_TOP, GUEST, GUEST_ZONE, LAN_ZONE, PORT_OF, RIG_AT, RIG_PAD, RT, STAND, SW, UPLINK, between, hub, stemOf, tagAt, toWorld } from "./layout";
import { Guest, LanSwitch, Rig, RgbCycle, RigShells, Router, WifiStand, isTap, useRgb } from "./gear";
import { Backdrop, Cart, Chairs, EventLights, HallFloor, Snacks, Tables, Zone, zoneGeometry } from "./room";
import { useDashTexture, useGlowTexture, useKeysTexture, useLobbyTexture } from "./paint";

function setCursor(on: boolean) {
  document.body.style.cursor = on ? "pointer" : "";
}

/* ----------------------------------------------------------------------------
 * Which network each thing is on, as a colour
 * ------------------------------------------------------------------------- */

/** The tournament network: Ethernet blue, a little brighter for a dark hall. */
const LAN_BLUE = "#3F8CFF";
/** No working address. */
const NO_NET = "#6B7488";

type NetKind = "lan" | "guest" | "stray" | "none";

function rigNet(id: RigId, net: Network): NetKind {
  const r = net[id];
  if (r.dropped) return "none";
  return r.net === LAN_NET ? "lan" : "stray";
}

function netColor(kind: NetKind, palette: ScenePalette): string {
  return kind === "lan" ? LAN_BLUE : kind === "guest" ? palette.ok : kind === "stray" ? palette.danger : NO_NET;
}

const PLACES = RIGS.map((id) => RIG_AT[id]);

function mix(a: string, b: string, t: number): string {
  return `#${new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString()}`;
}

/* ----------------------------------------------------------------------------
 * The scene
 * ------------------------------------------------------------------------- */

export default function Subnet3D({ lan, net, palette, brand, selected, pingFrom, lastPing, hint, reducedMotion, onPick, onMiss }: SubnetViewProps) {
  const [hover, setHover] = useState<NodeId | null>(null);
  useEffect(() => () => setCursor(false), []);
  const onHover = (id: NodeId, on: boolean) => {
    setHover((h) => (on ? id : h === id ? null : h));
    setCursor(on);
  };
  const apart = lan.guest === "apart";
  const guestColor = netColor(apart ? "guest" : "lan", palette);
  const tone = (t: "ok" | "danger" | "neutral") => (t === "ok" ? palette.ok : t === "danger" ? palette.danger : palette.muted);
  const shown = pingFrom ? null : lastPing;

  const ring = (id: NodeId) => ({
    on: selected === id || pingFrom === id,
    hint: hint.includes(id),
    hover: hover === id,
  });

  // Screens, their light on the table, RGB and the floor zones: built once, shared by every rig.
  const lobbyIn = useLobbyTexture("in", palette.ok, palette.danger, brand.primary);
  const lobbyOut = useLobbyTexture("out", palette.ok, palette.danger, brand.primary);
  const keysTex = useKeysTexture();
  const glowTex = useGlowTexture();
  const rgb = useRgb(RIGS.length + 1, keysTex);
  const screens = useMemo(() => {
    const bright = new THREE.Color(1.35, 1.35, 1.35);
    const spill = (color: string) =>
      new THREE.MeshBasicMaterial({
        map: glowTex,
        color: new THREE.Color(color).multiplyScalar(0.9),
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      });
    return {
      in: new THREE.MeshBasicMaterial({ map: lobbyIn, color: bright, toneMapped: false }),
      out: new THREE.MeshBasicMaterial({ map: lobbyOut, color: bright, toneMapped: false }),
      spillIn: spill("#4D7BFF"),
      spillOut: spill(palette.danger),
    };
  }, [lobbyIn, lobbyOut, glowTex, palette.danger]);
  useLayoutEffect(() => () => Object.values(screens).forEach((m) => m.dispose()), [screens]);
  const zones = useMemo(
    () => ({
      lan: zoneGeometry(LAN_ZONE, 0.32, 0.05),
      guest: zoneGeometry(GUEST_ZONE, 0.32, 0.05),
      pad: zoneGeometry(RIG_PAD, 0.16, 0.032),
    }),
    []
  );
  useLayoutEffect(
    () => () =>
      Object.values(zones).forEach((z) => {
        z.fill.dispose();
        z.edge.dispose();
      }),
    [zones]
  );

  // Each switch port's plug, in the colour of its cable's network.
  const plugs = Array.from({ length: 8 }, (_, i) => {
    if (i === UPLINK) return LAN_BLUE;
    const rig = RIGS.find((r) => PORT_OF[r] === i);
    return rig ? netColor(rigNet(rig, net), palette) : null;
  });

  const labels = buildLabels({ lan, net, palette, selected, pingFrom, hint, hover, shown, apart, tone });

  return (
    <Stage3D
      palette={palette}
      label={COPY.scene3d.aria}
      camera={[1.3, 8.4, 8.2]}
      target={[0, 0.5, 0.2]}
      fov={36}
      minDistance={4}
      maxDistance={20}
      insets={{ bottom: 26 }}
      labels={labels}
      animating={!reducedMotion}
      onMiss={onMiss}
      shadow={{ y: 0, size: 12, opacity: 0.4 }}
    >
      <EventLights />
      <RgbCycle sets={rgb} reducedMotion={reducedMotion} />
      <StageFloor radius={13} color={palette.panel} y={-0.15} />
      <HallFloor />

      {/* The networks, on the floor */}
      <Zone geometry={zones.lan} color={LAN_BLUE} fill={0.09} />
      <Zone geometry={zones.guest} color={guestColor} fill={apart ? 0.12 : 0.09} edge={apart ? 2.2 : 2} />
      {RIGS.map((id) => {
        const kind = rigNet(id, net);
        const lit = selected === id || pingFrom === id || hint.includes(id);
        return (
          <Zone
            key={id}
            geometry={zones.pad}
            place={RIG_AT[id]}
            color={lit ? palette.signal : netColor(kind, palette)}
            y={0.009}
            fill={kind === "lan" ? 0.08 : 0.2}
            edge={kind === "lan" && !lit ? 1.4 : 2.3}
          />
        );
      })}

      <Backdrop title={COPY.scene3d.banner} accent={brand.primary} signal={palette.signal} />
      <Tables rgb={rgb.strips[RIGS.length]} />
      <Chairs places={PLACES} accent={brand.primary} />
      <Snacks />
      <RigShells places={PLACES} />

      {RIGS.map((id, i) => {
        const s = deviceStatus(id, net, lan);
        const inLobby = s.tone === "ok";
        const place = RIG_AT[id];
        return (
          <group key={id}>
            <Rig
              place={place}
              dropped={net[id].dropped}
              screen={inLobby ? screens.in : screens.out}
              spill={inLobby ? screens.spillIn : screens.spillOut}
              rgb={rgb.strips[i]}
              keys={rgb.boards[i]}
              palette={palette}
              reducedMotion={reducedMotion}
            />
            <Halo at={toWorld(place, [0.11, 0.018, 0.3])} radius={1.0} palette={palette} reducedMotion={reducedMotion} {...ring(id)} />
            <Hit id={id} at={toWorld(place, [0.1, 0.55, 0.2])} size={[1.3, 1.1, 1.25]} ry={place.ry} onPick={onPick} onHover={onHover} />
          </group>
        );
      })}

      {/* The network cart: the switch and the router */}
      <Cart spare={LAN_BLUE} />
      <LanSwitch palette={palette} accent={brand.primary} plugs={plugs} reducedMotion={reducedMotion} />
      <Halo at={[SW[0], CART_TOP + 0.014, SW[2]]} radius={0.52} palette={palette} reducedMotion={reducedMotion} {...ring("switch")} />
      <Hit id="switch" at={[SW[0], SW[1] + 0.05, SW[2] + 0.05]} size={[0.9, 0.38, 0.6]} onPick={onPick} onHover={onHover} />
      <Router palette={palette} accent={brand.primary} reducedMotion={reducedMotion} />
      <Halo at={[RT[0], CART_TOP + 0.014, RT[2]]} radius={0.44} palette={palette} reducedMotion={reducedMotion} {...ring("router")} />
      <Hit id="router" at={[RT[0], RT[1] + 0.25, RT[2]]} size={[0.75, 0.6, 0.55]} onPick={onPick} onHover={onHover} />

      {/* Ethernet, coloured by the network it carries: every rig to the switch, the switch to the router, the router out to the Wi-Fi stand */}
      {CABLES.filter((c) => !c.wifi).map((c) => {
        const color = isRig(c.id) ? netColor(rigNet(c.id, net), palette) : c.id === "wifi" ? guestColor : LAN_BLUE;
        return <CableTube key={c.id} points={c.points} color={color} radius={0.03} glow={0.35} />;
      })}

      <WifiStand netColor={guestColor} onPick={onPick} onHover={onHover} reducedMotion={reducedMotion} />
      <Halo at={[STAND[0], 0.018, STAND[2]]} radius={0.5} palette={palette} reducedMotion={reducedMotion} {...ring("wifi")} />

      {/* A spectator with their phone on the guest Wi-Fi */}
      <Guest netColor={guestColor} />
      <Halo at={[GUEST[0], 0.018, GUEST[2]]} radius={0.5} palette={palette} reducedMotion={reducedMotion} {...ring("phone")} />
      <Hit id="phone" at={[GUEST[0], 0.8, GUEST[2]]} size={[0.8, 1.6, 0.8]} onPick={onPick} onHover={onHover} />

      {/* Short leader lines from things to names that sit off them */}
      <group userData={{ noFit: true }}>
        {(["switch", "router"] as NodeId[]).map((id) => {
          const stem = stemOf(id);
          return stem ? <Line key={id} points={stem} color={palette.muted} lineWidth={1.5} transparent opacity={0.75} /> : null;
        })}
      </group>

      {shown && <PingRun key={shown.n} ping={shown} palette={palette} glowTex={glowTex} reducedMotion={reducedMotion} />}
    </Stage3D>
  );
}

/* ----------------------------------------------------------------------------
 * Labels
 * ------------------------------------------------------------------------- */

function buildLabels({
  lan,
  net,
  palette,
  selected,
  pingFrom,
  hint,
  hover,
  shown,
  apart,
  tone,
}: {
  lan: Lan;
  net: Network;
  palette: ScenePalette;
  selected: NodeId | null;
  pingFrom: NodeId | null;
  hint: NodeId[];
  hover: NodeId | null;
  shown: PingShown | null;
  apart: boolean;
  tone: (t: "ok" | "danger" | "neutral") => string;
}): SceneLabel[] {
  const labels: SceneLabel[] = [];
  const important = (id: NodeId) => selected === id || pingFrom === id || hint.includes(id) || hover === id || shown?.from === id || shown?.to === id;
  const lit = (id: NodeId) => selected === id || pingFrom === id || hover === id || hint.includes(id);

  // One pill per thing: its name, then its address and state in the tone colour.
  for (const id of RIGS) {
    const r = net[id];
    const s = deviceStatus(id, net, lan);
    const danger = s.tone === "danger";
    labels.push({
      id,
      position: tagAt(id),
      priority: important(id) ? 6 : danger ? 3 : 1,
      content: (
        <Pill3D color={palette.text} border={lit(id) ? palette.signal : danger ? palette.danger : undefined}>
          <span className="flex flex-col items-center">
            <span>{nameOf(id)}</span>
            <span className="tabular-nums" style={{ color: tone(s.tone) }}>
              {danger ? "✕ " : "✓ "}
              {`${PREFIX}.${r.net}.${r.host}`}
            </span>
            {danger && <span style={{ color: palette.danger }}>{s.short}</span>}
          </span>
        </Pill3D>
      ),
    });
  }
  labels.push(
    {
      id: "router",
      position: tagAt("router"),
      priority: important("router") ? 6 : 2,
      content: (
        <Pill3D color={palette.text} border={lit("router") ? palette.signal : undefined}>
          <span className="flex flex-col items-center">
            <span>{nameOf("router")}</span>
            <span className="tabular-nums" style={{ color: palette.muted }}>{`${PREFIX}.${LAN_NET}.1`}</span>
          </span>
        </Pill3D>
      ),
    },
    {
      id: "switch",
      position: tagAt("switch"),
      priority: important("switch") ? 5 : 0,
      content: (
        <Pill3D color={palette.text} border={lit("switch") ? palette.signal : undefined}>
          {nameOf("switch")}
        </Pill3D>
      ),
    },
    {
      id: "wifi",
      position: tagAt("wifi"),
      priority: important("wifi") ? 6 : 2,
      content: (
        <Pill3D color={palette.text} border={lit("wifi") ? palette.signal : apart ? undefined : palette.danger}>
          <span className="flex flex-col items-center">
            <span>{nameOf("wifi")}</span>
            <span style={{ color: apart ? palette.ok : palette.danger }}>{apart ? `✓ ${COPY.short.guestApart}` : `✕ ${COPY.short.guestOpen}`}</span>
          </span>
        </Pill3D>
      ),
    },
    {
      id: "phone",
      position: tagAt("phone"),
      priority: important("phone") ? 6 : 1,
      content: (
        <Pill3D color={palette.text} border={lit("phone") ? palette.signal : undefined}>
          <span className="flex flex-col items-center">
            <span>{nameOf("phone")}</span>
            <span className="tabular-nums" style={{ color: palette.muted }}>{`${PREFIX}.${net.phone.net}.${net.phone.host}`}</span>
          </span>
        </Pill3D>
      ),
    }
  );
  // The last ping's result, where it ended.
  if (shown) {
    const at = shown.reply ? hub(shown.replier ?? shown.to) : hub(shown.stop ?? shown.from);
    const good = shown.why === "ok";
    labels.push({
      id: `ping-${shown.n}`,
      position: [at[0], at[1] + 0.62, at[2]],
      priority: 9,
      content: (
        <Pill3D color={good ? palette.ok : palette.danger} border={good ? palette.ok : palette.danger}>
          <span className="tabular-nums">
            {shown.reply
              ? good
                ? `✓ ${COPY.scene3d.reply(shown.ms)}`
                : `✕ ${COPY.scene3d.answered(nameOf(shown.replier ?? shown.to))}`
              : `✕ ${shown.why === "dropped" ? COPY.scene3d.noAddress : COPY.scene3d.timedOut}`}
          </span>
        </Pill3D>
      ),
    });
  }
  if (pingFrom && hover && hover !== pingFrom) {
    const at = hub(hover);
    labels.push({
      id: "tap-to-ping",
      position: [at[0], at[1] + 0.62, at[2]],
      priority: 8,
      content: (
        <Pill3D color={palette.signal} border={palette.signal}>
          {COPY.scene3d.tapToPing}
        </Pill3D>
      ),
    });
  }
  return labels;
}

/* ----------------------------------------------------------------------------
 * Taps
 * ------------------------------------------------------------------------- */

/** An invisible box a little bigger than the thing, so a fingertip finds it. */
function Hit({
  id,
  at,
  size,
  ry = 0,
  onPick,
  onHover,
}: {
  id: NodeId;
  at: V3;
  size: V3;
  ry?: number;
  onPick: (id: NodeId) => void;
  onHover: (id: NodeId, on: boolean) => void;
}) {
  return (
    <mesh
      position={at}
      rotation={[0, ry, 0]}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        if (!isTap(e)) return;
        e.stopPropagation();
        onPick(id);
      }}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        onHover(id, true);
      }}
      onPointerOut={() => onHover(id, false)}
    >
      <boxGeometry args={size} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
  );
}

/** A glowing ring on the floor: steady when picked, breathing when "Show me" points at it, faint on hover. */
function Halo({
  at,
  radius,
  on,
  hint,
  hover,
  palette,
  reducedMotion,
}: {
  at: V3;
  radius: number;
  on: boolean;
  hint: boolean;
  hover: boolean;
  palette: ScenePalette;
  reducedMotion: boolean;
}) {
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  const color = useMemo(() => glow(palette.signal, 1.8), [palette.signal]);
  useFrame(({ clock }) => {
    if (!mat.current) return;
    const base = on ? 1 : hint ? 0.85 : hover ? 0.45 : 0;
    mat.current.opacity = hint && !on && !reducedMotion ? 0.45 + 0.45 * Math.sin(clock.getElapsedTime() * 4) : base;
  });
  if (!on && !hint && !hover) return null;
  return (
    <mesh position={at} rotation={[-Math.PI / 2, 0, 0]} userData={{ noFit: true }} renderOrder={3}>
      <ringGeometry args={[radius * 0.9, radius, 64]} />
      <meshBasicMaterial ref={mat} color={color} transparent opacity={on ? 1 : 0.6} toneMapped={false} depthWrite={false} />
    </mesh>
  );
}

/* ----------------------------------------------------------------------------
 * A ping
 * ------------------------------------------------------------------------- */

/** How fast the ping light travels, in scene units per second. */
const SPEED = 3.6;
/** Lights trailing the pulse. */
const TRAIL = 7;
const TRAIL_GEO = new THREE.SphereGeometry(0.05, 10, 8);
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** Overshoots a little, then settles: for the X popping in. */
const backOut = (k: number) => 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2);

/**
 * The last ping: a bright pulse with a short trail runs out along the cables
 * and back in the OK colour (a reply), or out to where it stopped, bursts, and
 * leaves a red X there (a timeout). The route stays drawn until the next ping:
 * solid when it got through, dashed when it didn't. With less motion, only the
 * end state.
 */
function PingRun({ ping, palette, glowTex, reducedMotion }: { ping: PingShown; palette: ScenePalette; glowTex: THREE.Texture; reducedMotion: boolean }) {
  const points = useMemo(() => {
    const out: V3[] = [];
    for (let i = 0; i < ping.path.length - 1; i++) {
      const seg = between(ping.path[i], ping.path[i + 1]);
      for (const p of seg) {
        const last = out[out.length - 1];
        if (!last || Math.hypot(last[0] - p[0], last[1] - p[1], last[2] - p[2]) > 1e-4) out.push(p);
      }
    }
    return out;
  }, [ping.path]);
  const curve = useMemo(() => {
    if (points.length < 2) return null;
    const c = new THREE.CurvePath<THREE.Vector3>();
    for (let i = 0; i < points.length - 1; i++) {
      c.add(new THREE.LineCurve3(new THREE.Vector3(...points[i]), new THREE.Vector3(...points[i + 1])));
    }
    return c;
  }, [points]);
  const length = useMemo(() => (curve ? curve.getLength() : 0), [curve]);
  const tube = useMemo(
    () => (curve ? new THREE.TubeGeometry(curve, Math.min(700, Math.max(24, Math.ceil(length / 0.02))), 0.028, 6, false) : null),
    [curve, length]
  );
  useEffect(() => () => tube?.dispose(), [tube]);
  const dash = useDashTexture(Math.round(length / 0.2));

  const good = ping.why === "ok";
  const legs = ping.reply ? 2 : 1;
  const duration = curve ? Math.min(3.2, Math.max(0.8, length / SPEED)) * legs : 0;
  const colors = useMemo(
    () => ({
      route: glow(good ? palette.ok : ping.reply ? palette.signal : palette.danger, 1.9),
      out: glow(palette.signal, 2.8),
      back: glow(palette.ok, 2.8),
      core: glow(mix(palette.signal, "#FFFFFF", 0.65), 3.4),
      coreBack: glow(mix(palette.ok, "#FFFFFF", 0.65), 3.4),
      burst: glow(ping.reply ? (good ? palette.ok : palette.signal) : palette.danger, 2.4),
      danger: glow(palette.danger, 2.4),
    }),
    [good, ping.reply, palette.ok, palette.signal, palette.danger]
  );

  const routeMat = useRef<THREE.MeshBasicMaterial>(null);
  const pulse = useRef<THREE.Group>(null);
  const coreMat = useRef<THREE.MeshBasicMaterial>(null);
  const halo = useRef<THREE.Sprite>(null);
  const haloMat = useRef<THREE.SpriteMaterial>(null);
  const trail = useRef<THREE.InstancedMesh>(null);
  const burst = useRef<THREE.Group>(null);
  const burstMat = useRef<THREE.MeshBasicMaterial>(null);
  const cross = useRef<THREE.Group>(null);
  const start = useRef<number | null>(null);
  const scratch = useMemo(() => ({ v: new THREE.Vector3(), o: new THREE.Object3D(), c: new THREE.Color() }), []);

  // Trail colours must exist before the first draw.
  useLayoutEffect(() => {
    const m = trail.current;
    if (!m) return;
    const o = new THREE.Object3D();
    o.scale.setScalar(0);
    o.updateMatrix();
    for (let k = 0; k < TRAIL; k++) {
      m.setMatrixAt(k, o.matrix);
      m.setColorAt(k, new THREE.Color(0, 0, 0));
    }
    m.instanceMatrix.needsUpdate = true;
  }, []);

  useFrame(({ clock }) => {
    const now = clock.getElapsedTime();
    if (start.current === null) start.current = now;
    const elapsed = now - start.current;
    const t = duration > 0 ? elapsed / duration : 1;
    const done = reducedMotion || t >= 1;
    const { v, o, c } = scratch;

    if (routeMat.current) routeMat.current.opacity = done ? 0.95 : 0.3 + 0.3 * clamp01(t * 2);

    // The pulse and its trail.
    const g = pulse.current;
    if (g) {
      g.visible = !done && !!curve;
      if (g.visible && curve) {
        const back = legs === 2 && t >= 0.5;
        const u = legs === 2 ? (t < 0.5 ? t * 2 : 2 - t * 2) : t;
        curve.getPointAt(clamp01(u), v);
        g.position.copy(v);
        halo.current?.scale.setScalar(0.62 * (1 + 0.14 * Math.sin(elapsed * 28)));
        coreMat.current?.color.copy(back ? colors.coreBack : colors.core);
        haloMat.current?.color.copy(back ? colors.back : colors.out);
        const tr = trail.current;
        if (tr) {
          // Behind the pulse: toward the sender on the way out, toward the replier on the way back.
          const dir = back ? 1 : -1;
          for (let k = 0; k < TRAIL; k++) {
            curve.getPointAt(clamp01(u + dir * (k + 1) * (0.075 / Math.max(length, 0.1))), v);
            o.position.copy(v).sub(g.position);
            o.scale.setScalar(1 - (k + 1) / (TRAIL + 2));
            o.updateMatrix();
            tr.setMatrixAt(k, o.matrix);
            tr.setColorAt(k, c.copy(back ? colors.back : colors.out).multiplyScalar(0.7 * (1 - k / TRAIL)));
          }
          tr.instanceMatrix.needsUpdate = true;
          if (tr.instanceColor) tr.instanceColor.needsUpdate = true;
        }
      }
    }

    // A ring bursts where the pulse arrives: at the far end, and back home on a reply.
    const b = burst.current;
    if (b) {
      b.visible = false;
      if (curve && !reducedMotion) {
        for (const e of legs === 2 ? [0.5, 1] : [1]) {
          const since = (t - e) * duration;
          if (since < 0 || since > 0.7) continue;
          curve.getPointAt(legs === 2 && e === 1 ? 0 : 1, v);
          b.position.copy(v);
          const k = since / 0.7;
          b.scale.setScalar(0.06 + k * 0.4);
          if (burstMat.current) burstMat.current.opacity = 1 - k;
          b.visible = true;
        }
      }
    }

    // Where a ping stopped: a red X pops in once the pulse gets there.
    const x = cross.current;
    if (x) {
      x.visible = done;
      if (done) x.scale.setScalar(reducedMotion ? 1 : backOut(clamp01((elapsed - duration) / 0.35)));
    }
  });

  const stopAt = !ping.reply ? hub(ping.stop ?? ping.from) : null;
  return (
    <group userData={{ noFit: true }}>
      {tube && (
        <mesh geometry={tube} renderOrder={10}>
          <meshBasicMaterial
            ref={routeMat}
            color={colors.route}
            toneMapped={false}
            transparent
            opacity={reducedMotion ? 0.95 : 0.3}
            depthTest={false}
            depthWrite={false}
            alphaMap={ping.reply ? null : dash}
          />
        </mesh>
      )}
      {curve && (
        <group ref={pulse} visible={false}>
          <mesh renderOrder={12}>
            <sphereGeometry args={[0.075, 16, 12]} />
            <meshBasicMaterial ref={coreMat} color={colors.core} toneMapped={false} depthTest={false} depthWrite={false} />
          </mesh>
          <sprite ref={halo} scale={0.62} renderOrder={11}>
            <spriteMaterial
              ref={haloMat}
              map={glowTex}
              color={colors.out}
              transparent
              depthTest={false}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
              toneMapped={false}
            />
          </sprite>
          <instancedMesh ref={trail} args={[TRAIL_GEO, undefined, TRAIL]} renderOrder={11} frustumCulled={false}>
            <meshBasicMaterial toneMapped={false} transparent depthTest={false} depthWrite={false} blending={THREE.AdditiveBlending} />
          </instancedMesh>
        </group>
      )}
      <group ref={burst} visible={false}>
        <Billboard>
          <mesh renderOrder={11}>
            <ringGeometry args={[0.82, 1, 48]} />
            <meshBasicMaterial ref={burstMat} color={colors.burst} toneMapped={false} transparent depthTest={false} depthWrite={false} />
          </mesh>
        </Billboard>
      </group>
      {stopAt && (
        // Where it stopped: an X in a ring, facing the camera, so a timeout isn't shown by colour alone.
        <group ref={cross} position={stopAt} visible={false}>
          <Billboard>
            <mesh renderOrder={12}>
              <circleGeometry args={[0.2, 32]} />
              <meshBasicMaterial color="#05060A" transparent opacity={0.78} depthTest={false} depthWrite={false} />
            </mesh>
            <mesh renderOrder={13}>
              <ringGeometry args={[0.2, 0.245, 48]} />
              <meshBasicMaterial color={colors.danger} toneMapped={false} depthTest={false} depthWrite={false} />
            </mesh>
            {[0.785, -0.785].map((rz) => (
              <mesh key={rz} rotation={[0, 0, rz]} renderOrder={13}>
                <planeGeometry args={[0.27, 0.06]} />
                <meshBasicMaterial color={colors.danger} toneMapped={false} depthTest={false} depthWrite={false} />
              </mesh>
            ))}
          </Billboard>
        </group>
      )}
    </group>
  );
}
