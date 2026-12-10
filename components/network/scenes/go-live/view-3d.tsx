"use client";

// Go Live in 3D: the stream desk at a teen esports tournament. On a stage deck
// in front of the tournament's video wall, a streaming desk on a riser holds
// the game rig and the stream PC (RGB towers), a dual-monitor arm (the game
// on the left, the streaming software on the right) with an ON AIR light on
// top, a boom mic and, beside it, a camera on a tripod. The game rig, the
// camera and the mic feed the stream PC (thin lit cables); the stream PC
// reaches the router on its flight case over Wi-Fi (an arc through the access
// point) or a cable; from the router a translucent conduit climbs to the
// platform's ingest rack, and glowing lines fan out to an arc of viewers'
// screens. The conduit's clear shell is the upload; the bright core inside it
// is the stream's bitrate, with packets flowing along it. When frames drop,
// packets fall out of the conduit in the danger color and the viewers'
// screens freeze with a spinner; while the stream reconnects, the flow stops.
// When it's smooth, reactions float up off the viewers' screens.
//
// Things to do here:
// - Tap the stream PC (its monitor, key pad and tower) to go live or end the stream.
// - Drag the conduit up or down to change the bitrate.
// - Tap the cable coil to run a cable to the stream PC (or unplug it).
// - Tap the ingest server to switch between RTMP and SRT.
// - Tap the game rig, camera, mic or the viewers to hear what each one does.

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { Pill3D, Stage3D, StageFloor, useStageDragLock, type SceneLabel } from "../stage-3d";
import { CABLE, HomeRouter, glow, type V3 } from "../kit";
import { COPY, mbps, ms } from "./copy";
import { uploadOf, type SourceId } from "./model";
import {
  ApStand,
  BOOM,
  BoomMic,
  CAM_HEAD,
  CableCoil,
  Chair,
  Crowd,
  DualArm,
  EventStage,
  FlightCase,
  IngestServer,
  Keyboard,
  Monitor,
  Mouse,
  OnAirSign,
  RACK_INLET,
  RISER_Y,
  StreamDesk,
  StreamDeck,
  TOP,
  Tower,
  TripodCamera,
  ViewerWall,
  hash01,
  mix,
  useCanvasFonts,
  useScreens,
  useStudioScreen,
  viewerTargets,
  type ViewerLook,
} from "./gear";
import { viewerState } from "./view-flat";
import type { GoLiveViewProps } from "./index";

/* ----------------------------------------------------------------------------
 * Where everything stands
 * ------------------------------------------------------------------------- */

const GAME_TOWER: V3 = [-2.74, TOP, -0.36];
const STREAM_TOWER: V3 = [-0.46, TOP, -0.36];
const MON_W = 0.66;
const MON_H = 0.371;
const MON_Y = TOP + 0.42;
const MON_TURN = 0.16;
const GAME_MON: V3 = [-1.97, MON_Y, -0.46];
const STUDIO_MON: V3 = [-1.27, MON_Y, -0.46];
const ARM_BASE: V3 = [-1.62, TOP, -0.62];
/** Where each monitor meets its arm (the middle of its back). */
const vesa = (m: V3, turn: number): V3 => [m[0] - 0.055 * Math.sin(turn), m[1], m[2] - 0.055 * Math.cos(turn)];
const KEYBOARD: V3 = [-1.95, TOP + 0.004, -0.13];
const MOUSE: V3 = [-1.42, TOP + 0.004, -0.11];
const DECK: V3 = [-0.95, TOP, -0.16];
const MIC_BASE: V3 = [-2.47, TOP, -0.66];
const MIC_YAW = 0.43;
const at = (base: V3, p: V3): V3 => [base[0] + p[0], base[1] + p[1], base[2] + p[2]];
const MIC = at(MIC_BASE, BOOM.mic);
const CAM_AT: V3 = [-3.38, RISER_Y, 0.32];
const CAM_YAW = 1.36;
const CAM_LENS: V3 = [CAM_AT[0], RISER_Y + CAM_HEAD, CAM_AT[2]];
const CHAIR: V3 = [-1.97, RISER_Y, 0.68];
const ROUTER: V3 = [1.3, 0, -0.55];
const ROUTER_TOP = 0.72;
const AP: V3 = [1.05, 0, -1.75];
const COIL: V3 = [1.08, 0, 0.5];
const SERVER: V3 = [2.35, 0, -1.7];
const VIEWERS: V3 = [2.9, 0, 0.42];
const VIEWERS_ROT = -0.28;
const CROWD_SPOTS: V3[] = [
  [-2.9, 0, -2.25],
  [-2.1, 0, -2.7],
  [-1.25, 0, -2.3],
  [-0.4, 0, -2.75],
  [0.25, 0, -2.35],
];

const curve = (pts: V3[]) => new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, "centripetal");

/** The back of the stream PC, where every source and the network plug in. */
const PC_IN: V3 = [STREAM_TOWER[0], TOP + 0.24, -0.585];
const PATHS = {
  // Along the desk's back edge, behind the monitors
  game: curve([[GAME_TOWER[0], TOP + 0.24, -0.585], [-2.72, TOP + 0.06, -0.66], [-2.5, TOP + 0.008, -0.69], [-1.6, TOP + 0.008, -0.69], [-0.7, TOP + 0.008, -0.69], [-0.52, TOP + 0.09, -0.63], PC_IN]),
  // Down the tripod, along the riser behind the desk, up behind its far leg
  camera: curve([
    [CAM_LENS[0] - 0.02, CAM_LENS[1] - 0.04, CAM_LENS[2] - 0.02],
    [-3.4, 0.95, 0.3],
    [-3.39, RISER_Y + 0.01, 0.1],
    [-3.2, RISER_Y + 0.01, -0.85],
    [-1.6, RISER_Y + 0.01, -0.88],
    [-0.36, RISER_Y + 0.01, -0.85],
    [-0.36, TOP - 0.1, -0.77],
    [-0.42, TOP + 0.08, -0.74],
    [-0.45, TOP + 0.17, -0.66],
    PC_IN,
  ]),
  // Down the boom arm, then along the back edge with the game cable
  mic: curve([
    MIC,
    at(MIC_BASE, BOOM.tip),
    at(MIC_BASE, BOOM.elbow),
    at(MIC_BASE, BOOM.column),
    [MIC_BASE[0] + 0.03, TOP + 0.008, -0.705],
    [-1.6, TOP + 0.008, -0.705],
    [-0.7, TOP + 0.008, -0.705],
    [-0.5, TOP + 0.1, -0.64],
    PC_IN,
  ]),
  cable: curve([
    [STREAM_TOWER[0], TOP + 0.2, -0.585],
    [-0.4, TOP + 0.02, -0.76],
    [-0.3, RISER_Y + 0.01, -0.85],
    [0.5, RISER_Y + 0.01, -0.85],
    [0.68, 0.01, -0.83],
    [1.0, 0.01, -0.83],
    [1.3, 0.05, -0.81],
    [1.3, 0.6, -0.81],
    [1.3, ROUTER_TOP + 0.05, -0.71],
  ]),
  wifi: curve([[-0.4, TOP + 0.5, -0.45], [0.35, 1.95, -1.05], [1.0, 2.2, -1.66]]),
  apToRouter: curve([[1.05, 1.95, -1.77], [1.05, 0.02, -1.76], [1.18, 0.02, -1.1], [1.27, 0.02, -0.85], [1.3, 0.6, -0.81], [1.3, ROUTER_TOP + 0.04, -0.72]]),
  uplink: curve([
    [ROUTER[0], ROUTER_TOP + 0.12, ROUTER[2] - 0.07],
    [1.45, 1.5, -0.85],
    [1.82, 1.98, -1.3],
    [SERVER[0] + RACK_INLET[0], 1.75, SERVER[2] + RACK_INLET[2] + 0.04],
    [SERVER[0] + RACK_INLET[0], RACK_INLET[1] + 0.01, SERVER[2] + RACK_INLET[2]],
  ]),
} as const;

/** The viewers' screens in world space, for the lines that fan out to them. */
const VIEWER_TOPS: V3[] = (() => {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(...VIEWERS), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, VIEWERS_ROT, 0)), new THREE.Vector3(1, 1, 1));
  return viewerTargets().map((t) => new THREE.Vector3(...t.top).applyMatrix4(m).toArray() as V3);
})();
const FAN_FROM: V3 = [SERVER[0] + 0.22, 1.18, SERVER[2] + 0.32];
const FANS = VIEWER_TOPS.map((to) => {
  const mid: V3 = [(FAN_FROM[0] + to[0]) / 2, Math.max(FAN_FROM[1], to[1]) + 0.4, (FAN_FROM[2] + to[2]) / 2];
  return curve([FAN_FROM, mid, to]);
});

/** Upload or bitrate as a conduit radius: 4 Mbps is slim, 16 is fat. */
const pipeR = (mbpsValue: number) => 0.02 + 0.0058 * Math.min(18, mbpsValue);

/** A drag to turn the camera isn't a tap. */
const isTap = (e: ThreeEvent<MouseEvent>) => e.delta <= 6;

function setCursor(on: boolean) {
  document.body.style.cursor = on ? "pointer" : "";
}

type Target = "pc" | "pipe" | "coil" | "server" | "viewers" | SourceId;

export default function GoLive3D(props: GoLiveViewProps) {
  const { settings, net, check: c, live, dropping, dropped, palette, brand, reducedMotion, pointAt, locks } = props;
  const [hover, setHover] = useState<Target | null>(null);
  const fontsReady = useCanvasFonts();
  const screens = useScreens(palette, brand, fontsReady);
  const look: ViewerLook = viewerState(props);
  const trouble = live && (dropping || !c.holds);
  // The screen shows the stream's health, not each dropped frame, so it isn't redrawn every step.
  const studio = useStudioScreen(palette, brand, live, live && !c.holds, c.clear, fontsReady);
  const cabled = settings.link === "cable";
  const crowded = net.crowd > 0;
  const reconnecting = props.reconnecting;

  useEffect(() => () => setCursor(false), []);

  const hoverProps = (t: Target) => ({
    onPointerOver: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      setHover(t);
      setCursor(true);
    },
    onPointerOut: () => {
      setHover((h) => (h === t ? null : h));
      setCursor(false);
    },
  });
  const tap = (fn: () => void) => (e: ThreeEvent<MouseEvent>) => {
    if (!isTap(e)) return;
    e.stopPropagation();
    fn();
  };
  const lit = (t: Target, point: boolean) => hover === t || point;

  /* Labels -------------------------------------------------------------- */

  const S = COPY.scene3d;
  const stateColor = !live ? palette.muted : trouble ? palette.danger : palette.ok;
  const labels: SceneLabel[] = [
    {
      id: "pc",
      position: [STREAM_TOWER[0], TOP + 0.58, STREAM_TOWER[2]],
      priority: lit("pc", pointAt === "live") ? 6 : 4,
      content: (
        <span className="flex flex-col items-center gap-0.5">
          <Pill3D color={palette.text} border={lit("pc", pointAt === "live") ? palette.signal : undefined}>
            {S.streamPc}
          </Pill3D>
          <Pill3D color={live ? palette.signal : palette.text} border={live ? palette.signal : undefined} size={12}>
            {locks.live ?? (live ? `● ${S.end}` : `${S.goLive}`)}
          </Pill3D>
        </span>
      ),
    },
    {
      id: "pipe",
      position: PATHS.uplink.getPointAt(0.5).toArray(),
      priority: lit("pipe", pointAt === "bitrate") ? 6 : 5,
      content: (
        <span className="flex flex-col items-center gap-0.5 tabular-nums">
          <Pill3D color={c.fits ? palette.signal : palette.danger} border={lit("pipe", pointAt === "bitrate") ? palette.signal : c.fits ? undefined : palette.danger}>
            {c.fits ? "" : "✕ "}
            {COPY.meters.of(mbps(settings.bitrate), mbps(c.upload))}
          </Pill3D>
          <Pill3D color={palette.text} size={12}>
            {locks.settings ?? S.drag}
          </Pill3D>
        </span>
      ),
    },
    {
      id: "link",
      position: cabled ? [COIL[0], 0.45, COIL[2]] : [AP[0], 2.62, AP[2]],
      priority: lit("coil", pointAt === "cable") ? 6 : 3,
      content: cabled ? (
        <span className="flex flex-col items-center gap-0.5 tabular-nums">
          <Pill3D color={palette.text} border={lit("coil", pointAt === "cable") ? palette.signal : undefined}>
            {S.cableIn} · {mbps(uploadOf("cable", net))}
          </Pill3D>
          <Pill3D color={palette.muted} size={12}>
            {S.unplug}
          </Pill3D>
        </span>
      ) : (
        <Pill3D color={palette.text}>
          {S.wifi} · <span className="tabular-nums">{mbps(net.wifi)}</span>
        </Pill3D>
      ),
    },
    ...(!cabled
      ? [
          {
            id: "coil",
            position: [COIL[0], 0.42, COIL[2]],
            priority: lit("coil", pointAt === "cable") ? 6 : 3,
            content: (
              <Pill3D color={palette.text} border={lit("coil", pointAt === "cable") ? palette.signal : undefined}>
                {locks.cable ?? S.coil}
                {net.cable !== null && <span className="font-normal opacity-80 tabular-nums">{` · ${mbps(net.cable)}`}</span>}
              </Pill3D>
            ),
          } satisfies SceneLabel,
        ]
      : []),
    {
      id: "server",
      position: [SERVER[0], 2.0, SERVER[2]],
      priority: lit("server", pointAt === "protocol" || pointAt === "buffer") ? 6 : 4,
      content: (
        <span className="flex flex-col items-center gap-0.5">
          <Pill3D color={palette.text} border={lit("server", pointAt === "protocol" || pointAt === "buffer") ? palette.signal : undefined}>
            {S.server(COPY.protocol[settings.protocol])}
            {settings.protocol === "srt" && <span className="font-normal opacity-80 tabular-nums">{` · ${ms(settings.buffer)}`}</span>}
          </Pill3D>
          <Pill3D color={palette.muted} size={12}>
            {locks.server ?? S.tapSwitch}
          </Pill3D>
        </span>
      ),
    },
    {
      id: "viewers",
      position: [VIEWERS[0], 1.95, VIEWERS[2]],
      priority: 5,
      content: (
        <span className="flex flex-col items-center gap-0.5 tabular-nums">
          <Pill3D color={palette.text} border={hover === "viewers" ? palette.signal : undefined}>
            {S.viewers}
          </Pill3D>
          <Pill3D color={stateColor} border={live ? stateColor : undefined} size={12}>
            {look === "off"
              ? COPY.meters.notLive
              : reconnecting
                ? `✕ ${COPY.meters.reconnecting}`
                : `${look === "smooth" ? "✓" : "✕"} ${COPY.diagram.viewersState[look]}${dropped > 0 ? ` · ${dropped}` : ""}`}
          </Pill3D>
        </span>
      ),
    },
    {
      id: "game",
      position: [GAME_TOWER[0], TOP + 0.58, GAME_TOWER[2]],
      priority: hover === "game" ? 6 : 2,
      content: (
        <Pill3D color={palette.text} border={hover === "game" ? palette.signal : undefined}>
          {S.rig}
        </Pill3D>
      ),
    },
    {
      id: "camera",
      position: [CAM_LENS[0], CAM_LENS[1] + 0.2, CAM_LENS[2]],
      priority: hover === "camera" ? 6 : 1,
      content: (
        <Pill3D color={palette.text} border={hover === "camera" ? palette.signal : undefined}>
          {S.camera}
        </Pill3D>
      ),
    },
    {
      id: "mic",
      position: [MIC[0], MIC[1] + 0.16, MIC[2]],
      priority: hover === "mic" ? 6 : 1,
      content: (
        <Pill3D color={palette.text} border={hover === "mic" ? palette.signal : undefined}>
          {S.mic}
        </Pill3D>
      ),
    },
    ...(net.loss > 0
      ? [
          {
            id: "loss",
            position: PATHS.uplink.getPointAt(0.82).toArray(),
            priority: 3,
            content: (
              <Pill3D color={palette.danger} border={palette.danger} size={12}>
                {S.lost(Math.round(net.loss * 100))}
              </Pill3D>
            ),
          } satisfies SceneLabel,
        ]
      : []),
    ...(crowded
      ? [
          {
            id: "crowd",
            position: [-1.25, 2.1, -2.45],
            priority: 2,
            content: <Pill3D color={palette.muted}>{S.crowd}</Pill3D>,
          } satisfies SceneLabel,
        ]
      : []),
  ];

  const health = !live ? "off" : trouble ? "bad" : "ok";

  return (
    <Stage3D
      palette={palette}
      label={S.aria(mbps(settings.bitrate), mbps(c.upload))}
      camera={[2.0, 4.4, 9.8]}
      target={[0, 0.9, -0.6]}
      fov={38}
      minDistance={3.5}
      maxDistance={22}
      labels={labels}
      animating={!reducedMotion}
      shadow={{ y: 0, size: 12, opacity: 0.45 }}
    >
      <SceneLights palette={palette} />
      <StageFloor radius={13} color={palette.panel} y={-0.12} />
      <EventStage palette={palette} brand={brand} fontsReady={fontsReady} />
      <StreamDesk brand={brand} palette={palette} />

      {/* The dual-monitor arm, with the ON AIR light on top */}
      <DualArm base={ARM_BASE} to={[vesa(GAME_MON, MON_TURN), vesa(STUDIO_MON, -MON_TURN)]} />
      <group position={[ARM_BASE[0], TOP + 0.745, ARM_BASE[2]]}>
        <OnAirSign live={live} fontsReady={fontsReady} />
      </group>

      {/* The game rig: tower, left monitor, keyboard and mouse. Tap for what game capture does. */}
      <group {...hoverProps("game")} onClick={tap(() => props.onSource("game"))}>
        <group position={GAME_TOWER}>
          <Tower fans={brand.accent} bar={brand.primary} palette={palette} reducedMotion={reducedMotion} live={false} />
        </group>
        <group position={GAME_MON} rotation={[0, MON_TURN, 0]}>
          <Monitor w={MON_W} h={MON_H} map={screens.game} />
        </group>
        <group position={KEYBOARD}>
          <Keyboard accent={brand.accent} />
        </group>
        <group position={MOUSE}>
          <Mouse />
        </group>
        <HitBox at={[-2.245, TOP + 0.3, -0.36]} size={[1.23, 0.72, 0.74]} />
        <HoverRing at={[-2.24, RISER_Y, -0.3]} r={0.62} on={hover === "game"} color={palette.text} />
      </group>
      <group position={CHAIR} rotation={[0, 0.45, 0]}>
        <Chair accent={brand.primary} />
      </group>

      <group {...hoverProps("camera")} onClick={tap(() => props.onSource("camera"))}>
        <group position={CAM_AT} rotation={[0, CAM_YAW, 0]}>
          <TripodCamera live={live} />
          <HitBox at={[0, 0.68, 0]} size={[0.55, 1.36, 0.55]} />
        </group>
      </group>
      <group {...hoverProps("mic")} onClick={tap(() => props.onSource("mic"))}>
        <group position={MIC_BASE}>
          <BoomMic live={live} palette={palette} yaw={MIC_YAW} />
        </group>
        <HitBox at={[MIC[0] + 0.04, MIC[1], MIC[2] + 0.07]} size={[0.32, 0.3, 0.4]} />
      </group>

      {/* The stream PC: its monitor, the key pad, the tower. Tap to go live or end. */}
      <group {...hoverProps("pc")} onClick={tap(props.onLive)}>
        <group position={STUDIO_MON} rotation={[0, -MON_TURN, 0]}>
          <Monitor w={MON_W} h={MON_H} map={studio} glowColor={live ? (trouble ? palette.danger : palette.signal) : undefined} />
        </group>
        <group position={DECK}>
          <StreamDeck live={live} palette={palette} brand={brand} />
        </group>
        <group position={STREAM_TOWER}>
          <Tower fans={palette.signal} bar={brand.accent} palette={palette} reducedMotion={reducedMotion} live={live} />
        </group>
        <HitBox at={[-0.965, TOP + 0.3, -0.36]} size={[1.27, 0.72, 0.74]} />
        <HoverRing at={[-0.97, RISER_Y, -0.3]} r={0.62} on={lit("pc", pointAt === "live")} color={pointAt === "live" ? palette.signal : palette.text} />
      </group>

      {/* Sources into the stream PC */}
      {(["game", "camera", "mic"] as const).map((s, i) => (
        <Wire key={s} path={PATHS[s]} live={live} color={palette.signal} reducedMotion={reducedMotion} seed={i / 3} />
      ))}

      {/* Wi-Fi, or a cable: how the stream PC reaches the router */}
      <group position={AP}>
        <ApStand palette={palette} crowded={crowded && !cabled && live && !c.fits} />
      </group>
      <CableRun path={PATHS.apToRouter} color={CABLE.ethernet} />
      {cabled ? (
        <>
          <CableRun path={PATHS.cable} color={CABLE.ethernet} />
          <Flow path={PATHS.cable} live={live} bad={!c.fits} frozen={reconnecting} color={palette.signal} danger={palette.danger} count={8} speed={0.35} size={0.022} reducedMotion={reducedMotion} />
        </>
      ) : (
        <>
          <WifiArc path={PATHS.wifi} color={crowded ? palette.muted : palette.signal} />
          <Flow path={PATHS.wifi} live={live} bad={!c.fits} frozen={reconnecting} color={palette.signal} danger={palette.danger} count={7} speed={0.4} size={0.024} reducedMotion={reducedMotion} />
          <Flow path={PATHS.apToRouter} live={live} bad={false} frozen={reconnecting} color={palette.signal} danger={palette.danger} count={6} speed={0.35} size={0.018} reducedMotion={reducedMotion} />
        </>
      )}
      <group position={COIL} {...hoverProps("coil")} onClick={tap(props.onToggleLink)}>
        {!cabled && <CableCoil color={CABLE.ethernet} />}
        <HitBox at={[0, 0.2, 0]} size={[0.8, 0.5, 0.8]} />
        <HoverRing at={[0, 0, 0]} r={0.34} on={lit("coil", pointAt === "cable")} color={pointAt === "cable" ? palette.signal : palette.text} />
      </group>

      <group position={ROUTER}>
        <FlightCase height={ROUTER_TOP} />
        <group position={[0, ROUTER_TOP, 0]} scale={0.4}>
          <HomeRouter live palette={palette} accent={brand.primary} reducedMotion={reducedMotion} />
        </group>
      </group>

      {/* The upload: the shell is what the connection gives, the core is the bitrate. Drag it. */}
      <StreamPipe
        upload={c.upload}
        bitrate={settings.bitrate}
        fits={c.fits}
        live={live}
        loss={net.loss}
        recovers={c.recovers && !c.rtmpStuck}
        dropping={dropping}
        reconnecting={reconnecting}
        highlighted={lit("pipe", pointAt === "bitrate")}
        palette={palette}
        reducedMotion={reducedMotion}
        locked={!!locks.settings}
        onStep={props.onStepBitrate}
        onTap={() => props.onSay(locks.settings ?? COPY.hints.bitrate(mbps(c.upload), mbps(c.upload * 0.75)))}
        hover={hoverProps("pipe")}
      />

      {/* The platform's ingest server. Tap to switch protocol. */}
      <group position={SERVER} {...hoverProps("server")} onClick={tap(props.onToggleProtocol)}>
        <IngestServer palette={palette} health={health} protocol={COPY.protocol[settings.protocol]} reducedMotion={reducedMotion} fontsReady={fontsReady} />
        <HitBox at={[0, 0.85, 0]} size={[0.9, 1.75, 0.85]} />
        <HoverRing at={[0, 0, 0]} r={0.6} on={lit("server", pointAt === "protocol" || pointAt === "buffer")} color={pointAt === "protocol" || pointAt === "buffer" ? palette.signal : palette.text} />
      </group>

      {/* Out to the viewers: a fan of glowing lines from the platform */}
      {FANS.map((f, i) => (
        <group key={i}>
          <WifiArc path={f} color={live ? (trouble ? palette.danger : palette.signal) : palette.line} solid />
          <Flow path={f} live={live} bad={dropping} frozen={reconnecting} color={palette.signal} danger={palette.danger} count={5} speed={0.45} size={0.02} reducedMotion={reducedMotion} seed={hash01(i)} />
        </group>
      ))}
      <group position={VIEWERS} rotation={[0, VIEWERS_ROT, 0]} {...hoverProps("viewers")} onClick={tap(props.onViewers)}>
        <ViewerWall look={look} screens={screens} palette={palette} brand={brand} reducedMotion={reducedMotion} />
        <HitBox at={[0, 0.82, 0.22]} size={[2.2, 1.65, 0.95]} />
      </group>

      {crowded && <Crowd palette={palette} spots={CROWD_SPOTS} />}
    </Stage3D>
  );
}

/* ----------------------------------------------------------------------------
 * Light for this stage: a warm key on the desk, a rim from behind in the
 * signal color, and a soft wash on the viewers. No shadows of their own.
 * ------------------------------------------------------------------------- */

function SceneLights({ palette }: { palette: GoLiveViewProps["palette"] }) {
  const keyAim = useMemo(() => new THREE.Object3D(), []);
  const rimAim = useMemo(() => new THREE.Object3D(), []);
  const rim = useMemo(() => mix(palette.signal, "#FFFFFF", 0.45), [palette.signal]);
  return (
    <group userData={{ noFit: true }}>
      <primitive object={keyAim} position={[-0.9, 0.8, -0.6]} />
      <spotLight position={[2.6, 5.6, 4.4]} target={keyAim} color="#FFF1DE" intensity={70} angle={0.7} penumbra={0.9} decay={2} distance={0} />
      <primitive object={rimAim} position={[-1.3, 1.1, 0.2]} />
      <spotLight position={[-0.8, 3.4, -3.0]} target={rimAim} color={rim} intensity={24} angle={0.8} penumbra={1} decay={2} distance={0} />
      <pointLight position={[3.4, 2.4, 1.9]} color="#DCE6FF" intensity={5} distance={6} decay={2} />
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * Small parts
 * ------------------------------------------------------------------------- */

/** An invisible box that makes a small thing easy to tap. */
function HitBox({ at, size }: { at: V3; size: V3 }) {
  return (
    <mesh position={at} userData={{ noFit: true }}>
      <boxGeometry args={size} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
  );
}

/** A ring on the floor under a thing the pointer is over (or that "Show me" is pointing at). */
function HoverRing({ at, r, on, color }: { at: V3; r: number; on: boolean; color: string }) {
  if (!on) return null;
  return (
    <mesh position={[at[0], at[1] + 0.006, at[2]]} rotation={[-Math.PI / 2, 0, 0]} userData={{ noFit: true }}>
      <ringGeometry args={[r, r + 0.035, 48]} />
      <meshBasicMaterial color={color} transparent opacity={0.9} toneMapped={false} />
    </mesh>
  );
}

function useTube(path: THREE.Curve<THREE.Vector3>, radius: number, segments = 96, radial = 8) {
  const geo = useMemo(() => new THREE.TubeGeometry(path, segments, radius, radial, false), [path, radius, segments, radial]);
  useEffect(() => () => geo.dispose(), [geo]);
  return geo;
}

/** A plain cable along a path. */
function CableRun({ path, color }: { path: THREE.Curve<THREE.Vector3>; color: string }) {
  const geo = useTube(path, 0.012);
  return (
    <mesh geometry={geo}>
      <meshStandardMaterial color={color} roughness={0.5} />
    </mesh>
  );
}

/** A source cable into the stream PC, with small lights running along it while live. */
function Wire({ path, live, color, reducedMotion, seed }: { path: THREE.Curve<THREE.Vector3>; live: boolean; color: string; reducedMotion: boolean; seed: number }) {
  const geo = useTube(path, 0.007, 96);
  return (
    <group>
      <mesh geometry={geo}>
        <meshStandardMaterial color="#2C313D" roughness={0.6} emissive={live ? color : "#000"} emissiveIntensity={live ? 0.25 : 0} />
      </mesh>
      <Flow path={path} live={live} bad={false} color={color} danger={color} count={4} speed={0.3} size={0.014} reducedMotion={reducedMotion} seed={seed} />
    </group>
  );
}

/** A faint glowing path through the air: Wi-Fi, or the platform out to viewers. */
function WifiArc({ path, color, solid = false }: { path: THREE.Curve<THREE.Vector3>; color: string; solid?: boolean }) {
  const geo = useTube(path, solid ? 0.009 : 0.006, 64);
  return (
    <mesh geometry={geo} userData={{ noFit: true }}>
      <meshBasicMaterial color={glow(color, 1.1)} transparent opacity={solid ? 0.6 : 0.35} toneMapped={false} depthWrite={false} />
    </mesh>
  );
}

/**
 * Lights travelling along a path while live. When frames are dropping they
 * stutter and turn the danger color; while the stream reconnects they stop
 * where they are and dim. With reduced motion they sit still, spaced out.
 */
function Flow({
  path,
  live,
  bad,
  frozen = false,
  color,
  danger,
  count,
  speed,
  size,
  reducedMotion,
  seed = 0,
}: {
  path: THREE.Curve<THREE.Vector3>;
  live: boolean;
  bad: boolean;
  frozen?: boolean;
  color: string;
  danger: string;
  count: number;
  speed: number;
  size: number;
  reducedMotion: boolean;
  seed?: number;
}) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const tmp = useMemo(() => new THREE.Object3D(), []);
  const clock = useRef(0);
  const colors = useMemo(() => ({ ok: glow(color, 1.6), bad: glow(danger, 1.7), still: glow(color, 0.45) }), [color, danger]);
  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    for (let i = 0; i < count; i++) m.setColorAt(i, frozen ? colors.still : bad ? colors.bad : colors.ok);
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [bad, frozen, colors, count]);
  useFrame((_, delta) => {
    const m = mesh.current;
    if (!m) return;
    m.visible = live;
    if (!live) return;
    if (!frozen && !reducedMotion) clock.current += Math.min(delta, 0.1);
    const t = clock.current;
    for (let i = 0; i < count; i++) {
      let u = (seed + i / count + t * speed) % 1;
      // Dropping frames: the flow jerks along instead of running smoothly.
      if (bad && !frozen && !reducedMotion) u = Math.floor(u * 4) / 4 + (Math.sin(t * 9 + i) > 0.7 ? 0.03 : 0);
      path.getPointAt(Math.min(1, u), tmp.position);
      tmp.scale.setScalar(size);
      tmp.updateMatrix();
      m.setMatrixAt(i, tmp.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]} frustumCulled={false} userData={{ noFit: true }}>
      <sphereGeometry args={[1, 10, 8]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  );
}

const Z = new THREE.Vector3(0, 0, 1);
/** Scratch objects for placing packets, reused every frame. */
const SCRATCH = { o: new THREE.Object3D(), p: new THREE.Vector3(), tan: new THREE.Vector3() };

/**
 * Packets in the conduit: small bright pills riding the core. Frames that
 * don't make it fall out of the conduit in the danger color (every
 * `dropEvery`th packet); a stream that can't keep up jerks along; while it
 * reconnects everything stops and dims. With reduced motion the packets sit
 * still and the lost ones hang just below the conduit.
 */
function PipePackets({
  path,
  count,
  size,
  live,
  frozen,
  jerky,
  dropEvery,
  color,
  danger,
  muted,
  reducedMotion,
}: {
  path: THREE.Curve<THREE.Vector3>;
  count: number;
  size: number;
  live: boolean;
  frozen: boolean;
  jerky: boolean;
  dropEvery: number;
  color: string;
  danger: string;
  muted: string;
  reducedMotion: boolean;
}) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const clock = useRef(0);
  const col = useMemo(() => ({ ok: glow(color, 1.9), bad: glow(danger, 1.9), still: glow(muted, 0.7) }), [color, danger, muted]);
  useFrame((_, delta) => {
    const m = mesh.current;
    if (!m) return;
    m.visible = live;
    if (!live) return;
    if (!frozen && !reducedMotion) clock.current += Math.min(delta, 0.1);
    const t = clock.current;
    const { o, p, tan } = SCRATCH;
    for (let i = 0; i < count; i++) {
      let u = (i / count + t * 0.28) % 1;
      if (jerky && !frozen && !reducedMotion) u = Math.floor(u * 5) / 5 + 0.04 * Math.max(0, Math.sin(t * 9 + i));
      const faller = dropEvery > 0 && i % dropEvery === 0;
      const dropAt = 0.25 + 0.45 * hash01(i + 11);
      let c = frozen ? col.still : col.ok;
      let s = size;
      let stretch = 2.4;
      if (faller && (reducedMotion || u > dropAt)) {
        // Out of the conduit and down, tumbling a little sideways.
        const k = reducedMotion ? 0.4 : (u - dropAt) / 0.3;
        path.getPointAt(dropAt, p);
        path.getTangentAt(dropAt, tan);
        if (k >= 1) s = 0;
        else {
          p.addScaledVector(tan, 0.14 * k);
          p.x += (hash01(i) - 0.5) * 0.35 * k;
          p.z += (hash01(i + 5) - 0.5) * 0.35 * k;
          p.y -= 0.05 * k + 1.2 * k * k;
          s = size * (1 - 0.45 * k);
          stretch = 1.2;
          c = col.bad;
        }
      } else {
        path.getPointAt(Math.min(1, u), p);
        path.getTangentAt(Math.min(1, u), tan);
      }
      o.position.copy(p);
      o.quaternion.setFromUnitVectors(Z, tan);
      o.scale.set(s, s, s * stretch);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, c);
    }
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]} frustumCulled={false} userData={{ noFit: true }} renderOrder={3}>
      <sphereGeometry args={[1, 10, 8]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  );
}

/** Where the rings sit along the conduit. */
const RING_STOPS = [0.08, 0.2, 0.32, 0.44, 0.56, 0.68, 0.8];

/** Rings around the conduit and a fitting at each end, oriented along it. */
function ConduitFittings({ path, radius, color }: { path: THREE.Curve<THREE.Vector3>; radius: number; color: string }) {
  const rings = useRef<THREE.InstancedMesh>(null);
  const ends = useMemo(
    () =>
      [0.004, 0.996].map((u) => {
        const p = path.getPointAt(u);
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), path.getTangentAt(u));
        return { p: p.toArray() as V3, q };
      }),
    [path]
  );
  useLayoutEffect(() => {
    const m = rings.current;
    if (!m) return;
    const o = new THREE.Object3D();
    const tan = new THREE.Vector3();
    RING_STOPS.forEach((u, i) => {
      path.getPointAt(u, o.position);
      path.getTangentAt(u, tan);
      o.quaternion.setFromUnitVectors(Z, tan);
      o.scale.setScalar(radius * 1.06);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  }, [path, radius]);
  return (
    <group userData={{ noFit: true }}>
      <instancedMesh ref={rings} args={[undefined, undefined, RING_STOPS.length]} frustumCulled={false}>
        <torusGeometry args={[1, 0.07, 6, 28]} />
        <meshStandardMaterial color={color} metalness={0.6} roughness={0.3} transparent opacity={0.8} />
      </instancedMesh>
      {ends.map(({ p, q }, i) => (
        <mesh key={i} position={p} quaternion={q} scale={[radius * 1.35, 0.09, radius * 1.35]}>
          <cylinderGeometry args={[1, 1, 1, 16]} />
          <meshStandardMaterial color="#3A3F4A" metalness={0.75} roughness={0.35} />
        </mesh>
      ))}
    </group>
  );
}

/** Pixels of drag per bitrate step. */
const DRAG_STEP = 26;

/**
 * The upload conduit from the router to the ingest server. Its clear shell is
 * the upload; the glowing core is the bitrate, with packets riding it. Drag it
 * up for more bitrate, down for less (every DRAG_STEP pixels is one setting).
 */
function StreamPipe({
  upload,
  bitrate,
  fits,
  live,
  loss,
  recovers,
  dropping,
  reconnecting,
  highlighted,
  palette,
  reducedMotion,
  locked,
  onStep,
  onTap,
  hover,
}: {
  upload: number;
  bitrate: number;
  fits: boolean;
  live: boolean;
  loss: number;
  recovers: boolean;
  dropping: boolean;
  reconnecting: boolean;
  highlighted: boolean;
  palette: GoLiveViewProps["palette"];
  reducedMotion: boolean;
  locked: boolean;
  onStep: (dir: 1 | -1) => void;
  onTap: () => void;
  hover: { onPointerOver: (e: ThreeEvent<PointerEvent>) => void; onPointerOut: () => void };
}) {
  const path = PATHS.uplink;
  const shellR = pipeR(upload);
  const coreR = Math.min(shellR * 1.25, pipeR(bitrate) * 0.8);
  const shell = useTube(path, shellR, 96, 18);
  const core = useTube(path, coreR, 96, 12);
  const hit = useTube(path, 0.32, 40);
  const coreMat = useRef<THREE.MeshBasicMaterial>(null);
  const lock = useStageDragLock();
  const drag = useRef<{ y: number; moved: boolean } | null>(null);
  const stepRef = useRef(onStep);
  useEffect(() => {
    stepRef.current = onStep;
  }, [onStep]);
  // A drag past a few pixels isn't a tap.
  const dragged = useRef(false);

  useEffect(() => {
    const move = (e: PointerEvent) => {
      const d = drag.current;
      if (!d) return;
      const dy = d.y - e.clientY;
      if (Math.abs(dy) > 6) d.moved = true;
      if (Math.abs(dy) >= DRAG_STEP) {
        stepRef.current(dy > 0 ? 1 : -1);
        d.y = e.clientY;
      }
    };
    const up = () => {
      if (!drag.current) return;
      dragged.current = drag.current.moved;
      drag.current = null;
      lock(false);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      lock(false);
    };
  }, [lock]);

  useFrame(({ clock }) => {
    const m = coreMat.current;
    if (!m) return;
    const base = live && !reconnecting ? 0.85 : 0.28;
    m.opacity = !fits && live && !reconnecting && !reducedMotion ? base * (0.55 + 0.45 * Math.abs(Math.sin(clock.getElapsedTime() * 6))) : base;
  });

  const coreColor = useMemo(() => glow(fits ? palette.signal : palette.danger, 1.4), [fits, palette.signal, palette.danger]);
  const glass = useMemo(() => mix(palette.signal, "#FFFFFF", 0.55), [palette.signal]);
  const inner = useMemo(() => glow(palette.signal, 0.5), [palette.signal]);
  const dropEvery = reconnecting ? 0 : !fits ? 3 : dropping ? 4 : loss > 0 ? 6 : 0;
  return (
    <group>
      {/* The shell: clear glass outside, a faint tint seen through it */}
      <mesh geometry={shell} userData={{ noFit: true }} renderOrder={1}>
        <meshBasicMaterial color={inner} transparent opacity={highlighted ? 0.16 : 0.08} side={THREE.BackSide} toneMapped={false} depthWrite={false} />
      </mesh>
      <mesh geometry={core} userData={{ noFit: true }} renderOrder={2}>
        <meshBasicMaterial ref={coreMat} color={coreColor} transparent opacity={0.5} toneMapped={false} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      <PipePackets
        path={path}
        count={Math.round(6 + bitrate * 1.2)}
        size={Math.min(0.034, coreR * 0.62)}
        live={live}
        frozen={reconnecting}
        jerky={!fits || !recovers}
        dropEvery={dropEvery}
        color={palette.signal}
        danger={palette.danger}
        muted={palette.muted}
        reducedMotion={reducedMotion}
      />
      <mesh geometry={shell} userData={{ noFit: true }} renderOrder={4}>
        <meshStandardMaterial color={glass} transparent opacity={highlighted ? 0.34 : 0.2} roughness={0.1} metalness={0.1} depthWrite={false} />
      </mesh>
      <ConduitFittings path={path} radius={shellR} color={glass} />
      <mesh
        geometry={hit}
        userData={{ noFit: true }}
        onPointerDown={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          if (locked) return;
          drag.current = { y: e.clientY, moved: false };
          dragged.current = false;
          lock(true);
        }}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          if (dragged.current || !isTap(e)) return;
          onTap();
        }}
        {...hover}
      >
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}
