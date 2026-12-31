"use client";

// The place Mango flies. It acts out what lib/lula/little/rescue.ts already
// worked out, one card at a time, so what a kid sees is always what happened.

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { find, startOf, type Beat, type Flight, type Mission, type Spot, type Theme } from "@/lib/lula/little/rescue";
import { sfx } from "@/lib/lula/sound";
import { softDot } from "@/components/lula/planet/planet";
import { Burst, type Pop } from "@/components/lula/little/factory/stage";
import { Land, Model, useParts } from "@/components/lula/little/sync/lands";
import { ease, ToyCanvas, type StageProps } from "@/components/lula/little/sync/toy-kit";
import { LostBot, Mango, whoIs, type Mood } from "./cast";

const { damp, clamp, lerp } = THREE.MathUtils;
const PAINTS = ["#ffbe3d", "#f0694c", "#2fb59b", "#3f8fe0", "#fffdf5"];
const TILT = 0.86;
const LOW = 0.5;
const HIGH = 1.12;
const BIG = 0.66;
const LONG: Partial<Record<Beat["op"], number>> = { tl: 0.5, tr: 0.5, hop: 0.95 };

export interface RescueView {
  mission: Mission;
  /** Set while Mango is flying. */
  flight: Flight | null;
  /** How many cards it may play before it waits for the next tap. */
  upTo: number;
  /** The last try, drawn on the ground so they can see where it went. */
  trail: Flight | null;
  /** How far they've turned the view with a finger. */
  turn: React.RefObject<number>;
  onBeat: (i: number) => void;
  onEnd: () => void;
}

const face = (d: number) => Math.PI / 2 - (d * Math.PI) / 2;

function useMark() {
  const made = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    g.fillStyle = "#101d38";
    g.beginPath();
    g.arc(64, 64, 62, 0, 7);
    g.fill();
    g.fillStyle = "#ffbe3d";
    g.beginPath();
    g.arc(64, 64, 54, 0, 7);
    g.fill();
    g.fillStyle = "#101d38";
    g.font = "900 92px Arial, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("!", 64, 69);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  useEffect(() => () => made.dispose(), [made]);
  return made;
}

/** What's far away and below. */
function Far({ theme }: { theme: Theme }) {
  const kit = useParts("rescue");
  const dots = { garden: "#ffffff", farm: "#ffffff", cave: "#7d63ff", server: "#2fc8ff" }[theme];
  return (
    <>
      {[[-5, -5, -3, 9], [5, -6, -5, 10], [0, -7, 2, 9], [-7, -3, -9, 8], [7, -3, -10, 8]].map(([x, y, z, k], i) => (
        <sprite key={i} position={[x, y, z]} scale={[k, k * 0.5, 1]}>
          <spriteMaterial map={softDot()} color={dots} transparent opacity={theme === "garden" || theme === "farm" ? 0.9 : 0.35} depthWrite={false} />
        </sprite>
      ))}
      {theme === "garden" && (
        <group position={[-5.4, -4.6, -9]} scale={1.9}>
          <Land name="park" />
        </group>
      )}
      {theme === "farm" && (
        <group position={[5, -5, -9]} scale={2}>
          <Land name="wind" />
        </group>
      )}
      {(theme === "cave" || theme === "server") &&
        [[-5.6, -3.4, -5, 2.6], [5.4, -3.8, -6, 3], [-3.4, -4.6, -9, 3], [7, -5, -1, 2], [-7.4, -5, -0.6, 2], [1.6, -5.4, -11, 3.4]].filter((_, i) => theme === "cave" || (i !== 3 && i !== 4)).map(([x, y, z, k], i) => (
          <group key={i} position={[x, y, z]} scale={k} rotation={[0, i * 1.3, 0]}>
            <Model parts={kit[theme === "cave" ? "x_cave" : "x_server"]} />
          </group>
        ))}
    </>
  );
}
function Sails({ still }: { still: boolean }) {
  const kit = useParts("rescue");
  const g = useRef<THREE.Group>(null);
  useFrame((_, dt) => void (still || (g.current!.rotation.z -= Math.min(dt, 0.05) * 1.4)));
  return (
    <group ref={g} position={[0, 1.02, 0.17]}>
      <Model parts={kit.sails} />
    </group>
  );
}

function Scene({ mission, flight, upTo, trail, turn, onBeat, onEnd, still }: RescueView & { still: boolean }) {
  const { map, theme } = mission;
  const kit = useParts("rescue");
  const mark = useMark();
  const [cols, rows] = [map[0].length, map.length];
  const X = (x: number) => x - (cols - 1) / 2;
  const Z = (y: number) => y - (rows - 1) / 2;
  const start = useMemo(() => startOf(map), [map]);
  const robotAt = find(map, "R")!;
  const homeAt = find(map, "H");
  const me = useRef<THREE.Group>(null);
  const tip = useRef<THREE.Group>(null);
  const pal = useRef<THREE.Group>(null);
  const beam = useRef<THREE.Mesh>(null);
  const gate = useRef<THREE.Group>(null);
  const btn = useRef<THREE.Group>(null);
  const shade = useRef<THREE.Mesh>(null);
  const mood = useRef<Mood>("ok");
  const cheer = useRef(0);
  const pop = useRef<Pop>({ key: 0, at: [0, 0, 0], colors: PAINTS, wide: 0.8 });
  const s = useRef({ flight: null as Flight | null, i: 0, t: 0, told: -1, hum: false, x: start.x, y: start.y, d: start.d, up: LOW, have: false, home: false, open: false, end: 0, ended: false, look: 0 });

  useFrame(({ camera, size, clock }, dt) => {
    const step = Math.min(dt, 0.05);
    const t = still ? 0 : clock.elapsedTime;
    const r = s.current;
    const boom = (colors: string[], wide: number, high = 0.4) => (pop.current = { key: pop.current.key + 1, at: [X(r.x), high, Z(r.y)], colors, wide });
    if (r.flight !== flight) {
      const over = r.flight;
      Object.assign(r, { flight, i: 0, t: 0, told: -1, end: 0, ended: false });
      // Everybody goes back to where they began, unless it worked.
      if (flight || !over?.ok) Object.assign(r, { have: false, home: false, open: false });
      if (flight) Object.assign(r, { x: start.x, y: start.y, d: start.d });
    }
    let [lift, lean, side, shake] = [0, 0, 0, 0];
    let low = r.have && !r.home ? HIGH : LOW;
    mood.current = "ok";
    const b = flight?.beats[r.i];
    if (flight && b && r.i < upTo) {
      if (r.told !== r.i) {
        r.told = r.i;
        r.hum = false;
        onBeat(r.i);
        if (b.op === "hop") sfx.hop();
        else sfx.tick();
      }
      const long = still ? 0.3 : b.hit ? 1.25 : (LONG[b.op] ?? 0.62);
      r.t += step;
      const k = clamp(r.t / long, 0, 1);
      if (b.hit) {
        const out = still ? 0 : k < 0.36 ? ease(k / 0.36) : 1 - ease((k - 0.36) / 0.5 > 1 ? 1 : (k - 0.36) / 0.5);
        const far = (b.hit === "sky" ? 0.85 : 0.42) * out;
        r.x = lerp(b.from.x, b.to.x, far);
        r.y = lerp(b.from.y, b.to.y, far);
        r.d = lerp(b.from.d, b.to.d, ease(clamp(k * 4, 0, 1)));
        if (b.op === "hop") lift = Math.sin(Math.min(1, k / 0.72) * Math.PI) * 0.5;
        if (k > 0.33) {
          mood.current = "dizzy";
          shake = still ? 0 : Math.sin(r.t * 30) * 0.25 * (1 - k);
          if (!r.hum) {
            r.hum = true;
            if (b.hit === "sky") sfx.slip();
            else sfx.wrong();
            if (!still) boom(b.hit === "sky" ? ["#ffffff", "#bfe9f8"] : ["#ffbe3d", "#ffffff"], 0.6, LOW);
          }
        }
      } else {
        const e = still ? 1 : ease(k);
        r.x = lerp(b.from.x, b.to.x, e);
        r.y = lerp(b.from.y, b.to.y, e);
        r.d = lerp(b.from.d, b.to.d, still ? 1 : ease(clamp(k * (b.op === "tl" || b.op === "tr" ? 1 : 2.6), 0, 1)));
        if (!still && b.from.x + b.from.y !== b.to.x + b.to.y) lean = Math.sin(k * Math.PI) * 0.3;
        if (!still && (b.op === "tl" || b.op === "tr")) side = Math.sin(k * Math.PI) * (b.op === "tl" ? 0.25 : -0.25);
        if (b.op === "hop" && !still) lift = Math.sin(k * Math.PI) * 0.72;
      }
      const after = b.got === "robot" ? 0.9 : b.got === "home" ? 0.8 : b.got === "button" ? 0.7 : 0.08;
      if (r.t >= long && !b.hit) {
        if (b.got === "button" && !r.open) (sfx.snap(), (r.open = true));
        if (b.got === "robot" && !r.have) (sfx.right(), (r.have = true), still || boom(PAINTS, 0.5));
        if (b.got === "home" && !r.home) (sfx.snap(), (r.home = true));
        if (b.got) mood.current = "happy";
      }
      if (r.t >= long + (b.hit ? 0 : after)) {
        r.i++;
        r.t = 0;
      }
    } else if (flight && r.i >= flight.beats.length && !r.ended) {
      if (!r.end && flight.ok && !still) (boom(PAINTS, 1.3, 0.9), sfx.beep());
      r.end += step;
      mood.current = flight.ok ? "happy" : flight.beats.at(-1)?.hit ? "dizzy" : "sad";
      if (flight.ok && !still) {
        lift = Math.abs(Math.sin(r.end * 5)) * 0.2;
        side = Math.sin(r.end * 9) * 0.2;
      }
      if (r.end > (flight.ok ? 1.5 : 0.75)) {
        r.ended = true;
        onEnd();
      }
    }
    const won = !!flight?.ok && r.i >= flight.beats.length;
    if (won) mood.current = "happy";
    if (!flight) {
      // Back to the start, the short way.
      r.x = damp(r.x, start.x, still ? 99 : 5, step);
      r.y = damp(r.y, start.y, still ? 99 : 5, step);
      r.d = damp(r.d, start.d, still ? 99 : 5, step);
    }
    // With the arrow cards it only matters where Mango is, so it looks at the kid while it waits.
    r.look = damp(r.look, (!flight && mission.grade === 1) || won ? 1 : 0, 6, step);
    if (won && !homeAt) low = HIGH;
    if (won && homeAt) low = 0.62;
    r.up = damp(r.up, low, still ? 99 : 6, step);
    const g = me.current!;
    const aside = won && homeAt ? 0.62 : 0;
    g.position.set(X(r.x) + damp(g.position.x - X(r.x), aside, 6, step), r.up + lift + (still ? 0 : Math.sin(t * 2.1) * 0.035), Z(r.y));
    g.rotation.y = lerp(face(r.d), Math.round(face(r.d) / (Math.PI * 2)) * Math.PI * 2 + 0.25, r.look);
    tip.current!.rotation.set(lean, 0, side + shake);
    (shade.current!.position.set(g.position.x, 0.02, g.position.z), shade.current!.scale.setScalar(1.05 - lift * 0.5));

    // The robot: waiting, riding under Mango, or home.
    const p = pal.current!;
    cheer.current = damp(cheer.current, r.have ? 1 : 0, 5, step);
    if (r.home && homeAt) p.position.set(damp(p.position.x, X(homeAt[0]), 9, step), damp(p.position.y, 0.06, 7, step), damp(p.position.z, Z(homeAt[1]), 9, step));
    else if (r.have) p.position.set(damp(p.position.x, g.position.x, 14, step), damp(p.position.y, g.position.y - 0.98, 7, step), damp(p.position.z, g.position.z, 14, step));
    else p.position.set(damp(p.position.x, X(robotAt[0]), 7, step), damp(p.position.y, still ? 0 : Math.abs(Math.sin(t * 2.6)) * 0.05, 12, step), damp(p.position.z, Z(robotAt[1]), 7, step));
    beam.current!.visible = r.have && !r.home;
    beam.current!.position.set(g.position.x, g.position.y - 0.42, g.position.z);

    if (gate.current) gate.current.scale.y = damp(gate.current.scale.y, r.open ? 0.02 : 1, 6, step);
    if (btn.current) btn.current.position.y = damp(btn.current.position.y, r.open ? -0.07 : 0, 14, step);

    // Looking down at the whole map, with room to lean around it.
    const cam = camera as THREE.PerspectiveCamera;
    const half = Math.tan((cam.fov * Math.PI) / 360);
    const D = Math.max((cols + 0.7) / 2 / (half * (size.width / size.height)) + (rows / 2) * Math.cos(TILT), (rows * Math.sin(TILT) + 1.5) / 2 / half + 0.6);
    const yaw = turn.current + (still ? 0 : Math.sin(t * 0.25) * 0.04);
    cam.position.set(Math.sin(yaw) * Math.cos(TILT) * D, Math.sin(TILT) * D, Math.cos(yaw) * Math.cos(TILT) * D);
    cam.lookAt(0, 0.28, 0);
  });

  const seen: Spot[] = trail ? [startOf(map), ...trail.beats.filter((b) => !b.hit).map((b) => b.to)] : [];
  const crash = trail?.beats.find((b) => b.hit)?.to;
  return (
    <>
      <hemisphereLight args={theme === "cave" || theme === "server" ? ["#c9d2ff", "#5a4bb0", 0.6] : ["#ffffff", "#8fc97c", 0.36]} />
      <directionalLight position={[-3, 6, 4]} intensity={theme === "cave" || theme === "server" ? 0.95 : 0.98} color="#fff1d6" />
      <Far theme={theme} />
      {map.flatMap((row, y) =>
        [...row].map((c, x) =>
          c === "_" ? null : (
            <group key={`${x}-${y}`} position={[X(x), 0, Z(y)]}>
              <group rotation={[0, ((x * 7 + y * 3) % 4) * (theme === "farm" ? 0 : Math.PI / 2), 0]}>
                <Model parts={kit[`t_${theme}`]} />
              </group>
              {c === "T" && <Model parts={kit[`x_${theme}`]} />}
              {c === "T" && theme === "farm" && <Sails still={still} />}
              {c === "w" && <Model parts={kit[`w_${theme}`] ?? kit.w_garden} />}
              {c === "b" && (
                <>
                  <Model parts={kit.base} />
                  <group ref={btn}>
                    <Model parts={kit.btn} />
                  </group>
                </>
              )}
              {c === "G" && (
                <group ref={gate}>
                  <Model parts={kit.gate} />
                </group>
              )}
              {c === "H" && <Model parts={kit.pad} />}
            </group>
          )
        )
      )}
      {/* Where the last try went, and where it stopped. */}
      {!flight &&
        seen.map((p, i) => (
          <mesh key={i} position={[X(p.x), 0.03, Z(p.y)]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.13, 0.2, 28]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.85} />
          </mesh>
        ))}
      {!flight && crash && (
        <sprite position={[X(crash.x), 0.75, Z(crash.y)]} scale={0.62} renderOrder={5}>
          <spriteMaterial map={mark} depthTest={false} />
        </sprite>
      )}
      <mesh ref={shade} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.9, 0.9]} />
        <meshBasicMaterial map={softDot()} color="#0b1433" transparent opacity={0.65} depthWrite={false} />
      </mesh>
      <group ref={me} position={[X(start.x), LOW, Z(start.y)]}>
        <group ref={tip} scale={BIG}>
          <Mango mood={mood} still={still} />
        </group>
        {mission.grade === 2 && <Nose />}
      </group>
      <mesh ref={beam} visible={false}>
        <coneGeometry args={[0.36, 0.6, 28, 1, true]} />
        <meshBasicMaterial color="#8ffaf6" transparent opacity={0.4} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <group ref={pal} position={[X(robotAt[0]), 0, Z(robotAt[1])]} scale={0.46}>
        <LostBot who={whoIs(mission.id)} cheer={cheer} still={still} />
      </group>
      <Burst pop={pop} many={48} />
    </>
  );
}
/** An arrow in front of Mango, so the way it faces is plain even from behind. */
function Nose() {
  const shape = useMemo(() => {
    const a = new THREE.Shape();
    a.moveTo(0, 0.17);
    a.lineTo(0.15, -0.05);
    a.lineTo(-0.15, -0.05);
    return new THREE.ShapeGeometry(a);
  }, []);
  return (
    <mesh geometry={shape} position={[0, -0.44, 0.46]} rotation={[Math.PI / 2, 0, 0]}>
      <meshBasicMaterial color="#ffbe3d" side={THREE.DoubleSide} />
    </mesh>
  );
}

export default function RescueStage({ awake, onReady, ...props }: RescueView & StageProps) {
  return (
    <ToyCanvas awake={awake} onReady={onReady}>
      <Scene {...props} />
    </ToyCanvas>
  );
}
