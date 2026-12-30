"use client";

// The neighborhood in "Get the block online". Every light is on, but nobody has
// internet. A cable from the tower brings each place its own Wi-Fi. Then a
// message really travels: cut into packets, up to the tower, out to everybody.
// The models come from Franchise/launch_2027/keep_it_cool/art_02/block.py.

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { softDot } from "@/components/lula/planet/planet";
import { Model, useParts } from "./lands";
import { ToyCanvas, type StageProps } from "./toy-kit";

const { damp, clamp } = THREE.MathUtils;
/** Where the six places stand, going around the tower. */
const SPOTS = [[0.52, -0.6], [1.06, -0.02], [0.56, 0.58], [-0.56, 0.58], [-1.06, -0.02], [-0.52, -0.6]] as const;
/** Seconds for one trip along a cable. */
export const TRIP = 0.7;
/** The pieces one message is cut into, and how far apart they run. */
const PACKETS = ["#ffc94f", "#ff7a59", "#ffffff", "#5fe9f0"];
const SPREAD = 0.13;
/** How high each place's Wi-Fi floats. */
const TOPS = [0.6, 0.5, 0.62, 0.42, 0.55, 0.6];

export interface BlockProps {
  on: number[];
  /** The place whose cable came out. */
  loose: number | null;
  /** A message on its way. A new key starts a new trip. */
  mail: { from: number; key: number } | null;
  still: boolean;
  /** The real buttons, laid over each place so fingers and keyboards both work. */
  spotsRef: React.RefObject<(HTMLElement | null)[]>;
}

const CABLE = /* glsl */ `
varying vec2 vUv; uniform float uGrow, uTime, uWarn, uBusy;
void main(){
  if (vUv.x > uGrow) discard;
  vec3 c = mix(vec3(.16, .86, .9), vec3(1., .5, .16), uWarn);
  float run = smoothstep(.8, 1., fract(vUv.x * 2. - uTime * .7)) * uBusy;
  float tip = smoothstep(uGrow - .09, uGrow, vUv.x) * step(uGrow, .995);
  gl_FragColor = vec4(mix(c, vec3(1., .97, .8), max(run, tip)), 1.);
}`;

function Scene({ on, loose, mail, still, spotsRef }: BlockProps) {
  const parts = useParts("block");
  const all = useRef<THREE.Group>(null);
  const homes = useRef<(THREE.Group | null)[]>([]);
  const halos = useRef<(THREE.Sprite | null)[]>([]);
  const notes = useRef<(THREE.Group | null)[]>([]);
  const waves = useRef<(THREE.Group | null)[]>([]);
  const rings = useRef<THREE.Group>(null);
  const core = useRef<THREE.Sprite>(null);
  const sun = useRef<THREE.DirectionalLight>(null);
  const fill = useRef<THREE.HemisphereLight>(null);
  const trip = useRef({ key: -1, at: 0 });
  const wake = useRef(SPOTS.map(() => ({ grow: 0, glow: 0, hop: 9, was: false, warn: 0 })));
  const made = useMemo(() => {
    const paths = SPOTS.map(([x, z]) => {
      const far = Math.hypot(x, z);
      const p = (k: number, y: number) => new THREE.Vector3((x / far) * k, y, (z / far) * k);
      return new THREE.CatmullRomCurve3([p(0.2, 0.07), p(0.28, 0.045), p(far * 0.55, 0.05), p(far - 0.24, 0.05), p(far - 0.16, 0.08)]);
    });
    return {
      paths,
      tubes: paths.map((p) => new THREE.TubeGeometry(p, 40, 0.017, 8)),
      wires: paths.map(() => new THREE.ShaderMaterial({ uniforms: { uGrow: { value: 0 }, uTime: { value: 0 }, uWarn: { value: 0 }, uBusy: { value: 0 } }, vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, fragmentShader: CABLE })),
      glows: SPOTS.map(() => new THREE.MeshBasicMaterial({ vertexColors: true })),
      arcs: [0.075, 0.135, 0.195].map((r) => new THREE.TorusGeometry(r, 0.018, 8, 24, Math.PI * 0.5).rotateZ(Math.PI * 0.25)),
      signals: SPOTS.map(() => [0, 1, 2].map(() => new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, depthTest: false }))),
      hub: new THREE.MeshBasicMaterial({ vertexColors: true }),
    };
  }, []);
  const mats = useRef(made);
  useFrame(({ camera, clock, size, pointer, scene }, dt) => {
    const step = Math.min(dt, 0.05);
    const t = clock.elapsedTime;
    const m = mats.current;
    // Far enough back to see the whole island, whatever shape the screen is.
    const cam = camera as THREE.PerspectiveCamera;
    const half = Math.tan((cam.fov * Math.PI) / 360);
    const D = Math.max(1.5 / (half * (size.width / size.height)), 0.93 / half) + 0.35;
    cam.position.set(0, D * 0.64, D * 0.77);
    cam.lookAt(0, 0.1, 0.06);
    const g = all.current!;
    g.rotation.y = still ? 0 : damp(g.rotation.y, Math.sin(t * 0.3) * 0.07 + pointer.x * 0.12, 3, step);
    g.position.y = still ? 0 : Math.sin(t * 0.8) * 0.02;
    g.updateMatrixWorld();
    let awake = 0;
    wake.current.forEach((w, i) => {
      const up = on.includes(i) && loose !== i;
      if (up !== w.was) {
        w.was = up;
        w.hop = up ? 0 : 9;
      }
      w.hop += step;
      const grow = up ? 1 : loose === i ? 0.62 : 0;
      w.grow = still ? grow : clamp(w.grow + clamp(grow - w.grow, -step * 3, step / 0.5), 0, 1);
      // The lights come on when the cable gets there, not before.
      w.glow = still ? Number(up) : damp(w.glow, up && w.grow > 0.98 ? 1 : 0, 7, step);
      w.warn = damp(w.warn, loose === i ? 1 : 0, 6, step);
      awake += w.glow / SPOTS.length;
      const u = m.wires[i].uniforms;
      u.uGrow.value = w.grow;
      u.uTime.value = still ? 0 : t;
      u.uWarn.value = w.warn;
      u.uBusy.value = up && !still ? 1 : 0;
      m.glows[i].color.setRGB(1, 1, 1);
      // The Wi-Fi over each place: three arcs, filling up one after another.
      const wave = waves.current[i];
      if (wave) {
        wave.visible = w.glow > 0.05;
        wave.quaternion.copy(g.quaternion).invert().multiply(cam.quaternion);
        wave.scale.setScalar(0.6 + w.glow * 0.4);
        m.signals[i].forEach((mat, k) => (mat.opacity = w.glow * (still ? 1 : 0.35 + 0.65 * THREE.MathUtils.smoothstep(Math.sin(t * 2.6 - k * 0.85 + i), -0.4, 0.5))));
      }
      const j = w.hop < 0.95 && w.hop > 0.45 && !still ? Math.sin(((w.hop - 0.45) / 0.5) * Math.PI) : 0;
      const home = homes.current[i];
      if (home) {
        home.position.y = j * 0.1;
        home.scale.set(1 - j * 0.05, 1 + j * 0.12, 1 - j * 0.05);
      }
      const halo = halos.current[i];
      if (halo) halo.material.opacity = w.glow * 0.3 + j * 0.45;
      const spot = spotsRef.current[i];
      if (spot) {
        const p = new THREE.Vector3(SPOTS[i][0], 0.16, SPOTS[i][1]).applyMatrix4(g.matrixWorld).project(cam);
        const wide = Math.max(60, ((0.62 / (D * half * 2)) * size.height));
        spot.style.width = spot.style.height = `${wide}px`;
        spot.style.transform = `translate(${((p.x + 1) / 2) * size.width - wide / 2}px, ${((1 - p.y) / 2) * size.height - wide / 2}px)`;
      }
    });
    // A hello goes to the tower first, then out to everyone.
    if (mail && mail.key !== trip.current.key) trip.current = { key: mail.key, at: t };
    const life = mail && !still ? (t - trip.current.at) / TRIP : 9;
    // The tower is always calling out.
    rings.current!.children.forEach((r, i) => {
      const k = still ? 0.3 + i * 0.3 : (t * 0.35 + i / 3) % 1;
      r.scale.setScalar(0.12 + k * 0.6);
      ((r as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = (1 - k) * 0.55;
    });
    notes.current.forEach((n, i) => {
      if (!n) return;
      const sender = i === mail?.from;
      n.children.forEach((bit, j) => {
        const k = (sender ? life : life - 1.6) - j * SPREAD;
        bit.visible = k > 0 && k < 1;
        if (!bit.visible) return;
        bit.position.copy(m.paths[i].getPointAt(clamp(sender ? 1 - k : k, 0, 1))).y += 0.07;
        bit.rotation.set(t * 5 + j, t * 4, 0);
      });
    });
    const flash = life > 0.9 && life < 2 ? Math.sin(((life - 0.9) / 1.1) * Math.PI) : 0;
    core.current!.material.opacity = 0.35 + awake * 0.25 + flash * 0.4;
    core.current!.scale.setScalar(0.75 + flash * 0.5);
    // It is daytime, and a little sunnier once everybody is online.
    sun.current!.intensity = 1 + awake * 0.6;
    fill.current!.intensity = 0.75 + awake * 0.2;
    scene.environmentIntensity = 0.28 + awake * 0.12;
    mats.current.hub.color.setRGB(1, 1, 1);
  });
  return (
    <>
      <directionalLight ref={sun} position={[-2, 4, 3]} color="#ffe9c4" />
      <hemisphereLight ref={fill} args={["#a9c4ff", "#6a5aa0", 0.5]} />
      <group ref={all}>
        <Model parts={parts.ground} />
        <Model parts={parts.hub} glow={made.hub} />
        <group ref={rings} position={[0, 0.93, 0]} rotation={[-0.5, 0, 0]}>
          {[0, 1, 2].map((i) => (
            <mesh key={i} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[1, 0.03, 8, 56]} />
              <meshBasicMaterial color="#ffffff" transparent depthWrite={false} />
            </mesh>
          ))}
        </group>
        <sprite ref={core} position={[0, 0.62, 0]}>
          <spriteMaterial map={softDot()} color="#5fe9f0" transparent depthWrite={false} blending={THREE.AdditiveBlending} />
        </sprite>
        {SPOTS.map(([x, z], i) => (
          <group key={i}>
            <group position={[x, 0, z]}>
              <group ref={(o) => void (homes.current[i] = o)}>
                <Model parts={parts[`p${i}`]} glow={made.glows[i]} />
              </group>
              <sprite ref={(o) => void (halos.current[i] = o)} position={[0, 0.2, 0.1]} scale={1.05}>
                <spriteMaterial map={softDot()} color="#5fe9f0" transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
              </sprite>
              <group ref={(o) => void (waves.current[i] = o)} position={[0, TOPS[i], 0]} visible={false}>
                <mesh material={made.signals[i][0]} renderOrder={5}>
                  <sphereGeometry args={[0.027, 16, 12]} />
                </mesh>
                {made.arcs.map((a, k) => (
                  <mesh key={k} geometry={a} material={made.signals[i][k]} renderOrder={5} />
                ))}
              </group>
            </group>
            <mesh geometry={made.tubes[i]} material={made.wires[i]} />
            <group ref={(o) => void (notes.current[i] = o)}>
              {PACKETS.map((c) => (
                <mesh key={c} visible={false}>
                  <boxGeometry args={[0.068, 0.068, 0.068]} />
                  <meshBasicMaterial color={c} />
                </mesh>
              ))}
            </group>
          </group>
        ))}
      </group>
    </>
  );
}

export default function Block({ awake, onReady, ...props }: BlockProps & StageProps) {
  return (
    <ToyCanvas awake={awake} onReady={onReady}>
      <Scene {...props} />
    </ToyCanvas>
  );
}
