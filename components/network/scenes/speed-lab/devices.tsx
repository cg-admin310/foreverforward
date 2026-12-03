"use client";

// The six things a household does at once, each as a real object at about
// 1.5 units across: a game console with its controller, a phone on a stand
// posting a video, a creator's camera and ring light, a TV on its stand, a
// laptop on a video call, and a gaming headset on its hanger.
//
// `lit` is the color of the thing's lights and screen: the activity's color
// when it's running fine, the danger color when it's being squeezed, null
// when it's off.

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { M, OFF, glow, type V3 } from "../kit";
import type { Activity } from "./model";

export interface GadgetProps {
  lit: string | null;
  /** False when it isn't getting what it needs. */
  ok: boolean;
  /** Megabits a second it's getting, for how fast things move. */
  rate: number;
  reducedMotion: boolean;
}

const DARK_SCREEN = "#07080A";

/** Many copies of one small part (keys, vents) in a single draw call. */
function Parts({ at, children }: { at: V3[]; children: React.ReactNode }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const o = new THREE.Object3D();
    at.forEach((p, i) => {
      o.position.set(p[0], p[1], p[2]);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  }, [at]);
  return (
    <instancedMesh key={at.length} ref={ref} args={[undefined, undefined, at.length]}>
      {children}
    </instancedMesh>
  );
}

/** A light that glows when on and goes dark when off. */
function LightMat({ lit, strength = 1.6, off = OFF }: { lit: string | null; strength?: number; off?: string }) {
  return <meshBasicMaterial color={lit ? glow(lit, strength) : off} toneMapped={false} />;
}

/* ----------------------------------------------------------------------------
 * Game console, standing on its base, controller beside it
 * ------------------------------------------------------------------------- */

const CONSOLE_VENTS: V3[] = Array.from({ length: 9 }, (_, i) => [0, 1.07, -0.32 + i * 0.08]);

export function Console({ lit }: GadgetProps) {
  return (
    <group>
      <group position={[-0.18, 0, -0.05]}>
        {/* Round stand */}
        <mesh position={[0, 0.02, 0]}>
          <cylinderGeometry args={[0.26, 0.28, 0.04, 40]} />
          <meshStandardMaterial {...M.blackPlastic} />
        </mesh>
        {/* Black core */}
        <RoundedBox args={[0.2, 1.02, 0.78]} radius={0.03} smoothness={3} position={[0, 0.56, 0]}>
          <meshStandardMaterial {...M.gloss} />
        </RoundedBox>
        {/* White side panels, flaring a little past the core */}
        {[-1, 1].map((s) => (
          <RoundedBox key={s} args={[0.045, 1.1, 0.88]} radius={0.02} smoothness={3} position={[s * 0.125, 0.58, 0]}>
            <meshStandardMaterial color="#ECECEA" roughness={0.32} metalness={0.02} />
          </RoundedBox>
        ))}
        {/* Vents across the top of the core */}
        <Parts at={CONSOLE_VENTS}>
          <boxGeometry args={[0.15, 0.01, 0.035]} />
          <meshStandardMaterial color="#050506" roughness={0.9} />
        </Parts>
        {/* Light strips between panel and core, down the front */}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.101, 0.6, 0.392]}>
            <boxGeometry args={[0.01, 0.86, 0.01]} />
            <LightMat lit={lit} strength={1.8} />
          </mesh>
        ))}
        {/* Disc slot and buttons on the front */}
        <mesh position={[0.125, 0.36, 0.441]}>
          <boxGeometry args={[0.016, 0.34, 0.004]} />
          <meshStandardMaterial color="#0A0A0B" roughness={0.8} />
        </mesh>
        {[0.16, 0.24].map((y) => (
          <mesh key={y} position={[0, y, 0.392]}>
            <boxGeometry args={[0.05, 0.012, 0.006]} />
            <meshStandardMaterial {...M.blackPlastic} />
          </mesh>
        ))}
      </group>
      <Controller position={[0.46, 0, 0.32]} rotation={-0.5} lit={lit} />
    </group>
  );
}

function Controller({ position, rotation, lit }: { position: V3; rotation: number; lit: string | null }) {
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <RoundedBox args={[0.3, 0.06, 0.15]} radius={0.028} smoothness={3} position={[0, 0.045, 0]}>
        <meshStandardMaterial color="#ECECEA" roughness={0.35} />
      </RoundedBox>
      {/* Grips */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.12, 0.04, 0.075]} rotation={[Math.PI / 2, 0, s * 0.45]}>
          <capsuleGeometry args={[0.042, 0.1, 6, 14]} />
          <meshStandardMaterial color="#ECECEA" roughness={0.35} />
        </mesh>
      ))}
      {/* Touchpad and thumbsticks */}
      <mesh position={[0, 0.077, -0.02]}>
        <boxGeometry args={[0.11, 0.006, 0.07]} />
        <meshStandardMaterial {...M.blackPlastic} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.055, 0.08, 0.045]}>
          <mesh>
            <cylinderGeometry args={[0.018, 0.022, 0.025, 16]} />
            <meshStandardMaterial {...M.blackPlastic} />
          </mesh>
          <mesh position={[0, 0.016, 0]}>
            <cylinderGeometry args={[0.026, 0.026, 0.008, 18]} />
            <meshStandardMaterial color="#26272B" roughness={0.75} />
          </mesh>
        </group>
      ))}
      {/* Light bar around the touchpad */}
      <mesh position={[0, 0.079, -0.058]}>
        <boxGeometry args={[0.12, 0.004, 0.006]} />
        <LightMat lit={lit} />
      </mesh>
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * Phone on a desk stand, posting a video
 * ------------------------------------------------------------------------- */

export function PhoneOnStand({ lit, rate, reducedMotion }: GadgetProps) {
  const fill = useRef<THREE.Group>(null);
  const progress = useRef(0);
  useFrame((_, delta) => {
    const g = fill.current;
    if (!g) return;
    if (!lit) {
      g.scale.x = 0.0001;
      return;
    }
    if (reducedMotion) {
      g.scale.x = 0.6;
      return;
    }
    // A bigger share of the upload moves the bar faster.
    progress.current = (progress.current + delta * Math.min(0.9, Math.max(0.06, rate / 40))) % 1;
    g.scale.x = Math.max(0.0001, progress.current);
  });
  const tilt = -0.32;
  return (
    <group>
      {/* Aluminum stand: base, back support, front lip */}
      <RoundedBox args={[0.5, 0.03, 0.42]} radius={0.012} position={[0, 0.015, 0]}>
        <meshStandardMaterial {...M.aluminum} />
      </RoundedBox>
      <mesh position={[0, 0.33, -0.04]} rotation={[tilt, 0, 0]}>
        <boxGeometry args={[0.3, 0.62, 0.025]} />
        <meshStandardMaterial {...M.aluminum} />
      </mesh>
      <mesh position={[0, 0.05, 0.1]}>
        <boxGeometry args={[0.44, 0.05, 0.04]} />
        <meshStandardMaterial {...M.aluminum} />
      </mesh>
      {/* The phone, leaning back on the stand */}
      <group position={[0, 0.5, 0.0]} rotation={[tilt, 0, 0]}>
        <RoundedBox args={[0.42, 0.86, 0.035]} radius={0.05} smoothness={3}>
          <meshStandardMaterial {...M.gloss} />
        </RoundedBox>
        <group position={[0, 0, 0.0185]}>
          <mesh>
            <planeGeometry args={[0.38, 0.8]} />
            <meshBasicMaterial color={lit ? "#0F1218" : DARK_SCREEN} toneMapped={false} />
          </mesh>
          {/* Front camera */}
          <mesh position={[0, 0.375, 0.001]}>
            <circleGeometry args={[0.012, 16]} />
            <meshBasicMaterial color="#000000" />
          </mesh>
          {lit && (
            <>
              {/* App frame: top bar, the video being posted, caption, upload bar */}
              <mesh position={[0, 0.33, 0.001]}>
                <planeGeometry args={[0.32, 0.02]} />
                <meshBasicMaterial color="#3A3F4A" toneMapped={false} />
              </mesh>
              <mesh position={[0, 0.08, 0.001]}>
                <planeGeometry args={[0.32, 0.4]} />
                <meshBasicMaterial color={glow(lit, 0.85)} toneMapped={false} />
              </mesh>
              <mesh position={[0.008, 0.08, 0.002]} rotation={[0, 0, -Math.PI / 2]}>
                <circleGeometry args={[0.05, 3]} />
                <meshBasicMaterial color={glow("#FFFFFF", 1.1)} toneMapped={false} />
              </mesh>
              {[
                [0.26, -0.17],
                [0.18, -0.2],
              ].map(([w, y]) => (
                <mesh key={y} position={[-0.16 + w / 2, y, 0.001]}>
                  <planeGeometry args={[w, 0.016]} />
                  <meshBasicMaterial color="#5A606C" toneMapped={false} />
                </mesh>
              ))}
              <mesh position={[0, -0.29, 0.001]}>
                <planeGeometry args={[0.3, 0.024]} />
                <meshBasicMaterial color="#232730" toneMapped={false} />
              </mesh>
              <group ref={fill} position={[-0.15, -0.29, 0.002]}>
                <mesh position={[0.15, 0, 0]}>
                  <planeGeometry args={[0.3, 0.024]} />
                  <meshBasicMaterial color={glow(lit, 1.6)} toneMapped={false} />
                </mesh>
              </group>
            </>
          )}
        </group>
      </group>
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * Creator setup: a camera on a tripod, shooting through a ring light
 * ------------------------------------------------------------------------- */

const UP = new THREE.Vector3(0, 1, 0);

/** Legs that run from `apex` out to feet on a circle under it, as position + rotation. */
function splayedLegs(apex: V3, spread: number, count: number, turn = 0) {
  const top = new THREE.Vector3(...apex);
  return Array.from({ length: count }, (_, i) => {
    const a = turn + (i / count) * Math.PI * 2;
    const foot = new THREE.Vector3(apex[0] + Math.cos(a) * spread, 0.01, apex[2] + Math.sin(a) * spread);
    const dir = top.clone().sub(foot);
    const len = dir.length();
    const q = new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize());
    const mid = foot.clone().add(top).multiplyScalar(0.5);
    return {
      position: [mid.x, mid.y, mid.z] as V3,
      rotation: new THREE.Euler().setFromQuaternion(q),
      len,
    };
  });
}

const TRIPOD = splayedLegs([0, 0.86, 0.12], 0.34, 3, Math.PI / 2);
const LIGHT_FEET = splayedLegs([0, 0.18, -0.4], 0.22, 3, -Math.PI / 2);

export function CreatorRig({ lit, ok }: GadgetProps) {
  return (
    <group>
      {/* Ring light on its stand, behind the camera */}
      <group>
        {LIGHT_FEET.map((l, i) => (
          <mesh key={i} position={l.position} rotation={l.rotation}>
            <cylinderGeometry args={[0.012, 0.012, l.len, 8]} />
            <meshStandardMaterial {...M.darkMetal} />
          </mesh>
        ))}
        <mesh position={[0, 0.7, -0.4]}>
          <cylinderGeometry args={[0.016, 0.018, 1.06, 10]} />
          <meshStandardMaterial {...M.darkMetal} />
        </mesh>
        <group position={[0, 1.2, -0.4]}>
          <mesh>
            <torusGeometry args={[0.36, 0.045, 14, 64]} />
            <meshStandardMaterial {...M.blackPlastic} />
          </mesh>
          <mesh position={[0, 0, 0.03]}>
            <torusGeometry args={[0.36, 0.028, 10, 64]} />
            <LightMat lit={lit ? "#FFF3E0" : null} strength={ok ? 1.35 : 0.7} off="#2B2C31" />
          </mesh>
          {/* Holder arm across the back */}
          <mesh position={[0, -0.2, -0.02]}>
            <boxGeometry args={[0.03, 0.4, 0.02]} />
            <meshStandardMaterial {...M.darkMetal} />
          </mesh>
        </group>
      </group>

      {/* Tripod */}
      {TRIPOD.map((l, i) => (
        <mesh key={i} position={l.position} rotation={l.rotation}>
          <cylinderGeometry args={[0.014, 0.01, l.len, 8]} />
          <meshStandardMaterial {...M.darkMetal} />
        </mesh>
      ))}
      <mesh position={[0, 0.93, 0.12]}>
        <cylinderGeometry args={[0.022, 0.022, 0.16, 10]} />
        <meshStandardMaterial {...M.aluminum} />
      </mesh>
      <mesh position={[0, 1.02, 0.12]}>
        <boxGeometry args={[0.12, 0.04, 0.1]} />
        <meshStandardMaterial {...M.darkMetal} />
      </mesh>

      {/* Camera body, lens forward */}
      <group position={[0, 1.15, 0.12]}>
        <RoundedBox args={[0.34, 0.22, 0.15]} radius={0.025} smoothness={3}>
          <meshStandardMaterial {...M.blackPlastic} />
        </RoundedBox>
        {/* Grip */}
        <RoundedBox args={[0.07, 0.2, 0.1]} radius={0.025} position={[0.15, -0.005, 0.04]}>
          <meshStandardMaterial color="#232428" roughness={0.85} />
        </RoundedBox>
        {/* Viewfinder hump and hot shoe */}
        <RoundedBox args={[0.1, 0.07, 0.11]} radius={0.02} position={[-0.04, 0.13, -0.01]}>
          <meshStandardMaterial {...M.blackPlastic} />
        </RoundedBox>
        {/* Lens */}
        <group position={[-0.02, -0.005, 0.075]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh position={[0, 0.07, 0]}>
            <cylinderGeometry args={[0.072, 0.078, 0.14, 32]} />
            <meshStandardMaterial {...M.blackPlastic} />
          </mesh>
          <mesh position={[0, 0.1, 0]}>
            <cylinderGeometry args={[0.08, 0.08, 0.04, 32]} />
            <meshStandardMaterial color="#2C2E33" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.142, 0]}>
            <cylinderGeometry args={[0.074, 0.074, 0.004, 32]} />
            <meshStandardMaterial {...M.aluminum} />
          </mesh>
          <mesh position={[0, 0.145, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.062, 32]} />
            <meshPhysicalMaterial color="#0C1220" roughness={0.05} metalness={0.3} clearcoat={1} />
          </mesh>
        </group>
        {/* Tally light: on while it's live */}
        <mesh position={[0.1, 0.08, 0.077]}>
          <circleGeometry args={[0.014, 16]} />
          <LightMat lit={lit} strength={2.2} />
        </mesh>
      </group>
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * TV on a pedestal stand, showing a picture
 * ------------------------------------------------------------------------- */

/** A calm landscape for the TV, drawn once in code. */
function usePicture(): THREE.CanvasTexture {
  const tex = useMemo(() => {
    const w = 512;
    const h = 288;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, "#1C2D5A");
      sky.addColorStop(0.55, "#C8708A");
      sky.addColorStop(1, "#F2B36B");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#FFE3A8";
      ctx.beginPath();
      ctx.arc(w * 0.68, h * 0.56, 34, 0, Math.PI * 2);
      ctx.fill();
      const hills: [string, number, number][] = [
        ["#4C3A5E", 0.62, 30],
        ["#2E2843", 0.72, 22],
        ["#17162A", 0.84, 16],
      ];
      for (const [color, base, amp] of hills) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let x = 0; x <= w; x += 8) {
          ctx.lineTo(x, h * base - Math.sin(x / (60 + amp * 2) + amp) * amp - Math.sin(x / 23) * 4);
        }
        ctx.lineTo(w, h);
        ctx.fill();
      }
    }
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }, []);
  useEffect(() => () => tex.dispose(), [tex]);
  return tex;
}

/** A buffering wheel, shown over a picture that isn't getting enough. */
function Spinner({ radius, reducedMotion }: { radius: number; reducedMotion: boolean }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((_, delta) => {
    if (ref.current && !reducedMotion) ref.current.rotation.z -= delta * 4;
  });
  return (
    <mesh ref={ref}>
      <torusGeometry args={[radius, radius * 0.14, 8, 40, Math.PI * 1.5]} />
      <meshBasicMaterial color={glow("#FFFFFF", 1.2)} toneMapped={false} />
    </mesh>
  );
}

export function TvOnStand({ lit, ok, reducedMotion }: GadgetProps) {
  const picture = usePicture();
  return (
    <group>
      <RoundedBox args={[0.72, 0.03, 0.32]} radius={0.012} position={[0, 0.015, 0]}>
        <meshStandardMaterial {...M.darkMetal} />
      </RoundedBox>
      <mesh position={[0, 0.2, -0.04]}>
        <boxGeometry args={[0.09, 0.36, 0.04]} />
        <meshStandardMaterial {...M.darkMetal} />
      </mesh>
      <group position={[0, 0.86, 0]}>
        <RoundedBox args={[1.64, 0.95, 0.045]} radius={0.012} smoothness={2}>
          <meshStandardMaterial {...M.blackPlastic} />
        </RoundedBox>
        <mesh position={[0, 0.01, 0.0235]}>
          <planeGeometry args={[1.6, 0.9]} />
          {lit ? (
            <meshBasicMaterial map={picture} color={ok ? "#FFFFFF" : "#5A5A5A"} toneMapped={false} />
          ) : (
            <meshBasicMaterial color={DARK_SCREEN} toneMapped={false} />
          )}
        </mesh>
        {lit && !ok && (
          <group position={[0, 0.01, 0.026]}>
            <Spinner radius={0.09} reducedMotion={reducedMotion} />
          </group>
        )}
        {/* Standby light in the bottom bezel */}
        <mesh position={[0.72, -0.462, 0.0235]}>
          <planeGeometry args={[0.03, 0.008]} />
          <LightMat lit={lit} strength={1.4} />
        </mesh>
      </group>
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * Laptop on a video call
 * ------------------------------------------------------------------------- */

const KEYS: V3[] = (() => {
  const out: V3[] = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 13; c++) out.push([-0.444 + c * 0.074, 0.052, -0.2 + r * 0.074]);
  }
  return out;
})();

const FACE_TONES = ["#C99B7A", "#7A5238", "#E4C3A2", "#9C6B4C"];
const SHIRTS = ["#3E5C8A", "#7C4A6E", "#3F6B55", "#8A6A3E"];

export function LaptopCall({ lit, ok, reducedMotion }: GadgetProps) {
  const tile = { w: 0.52, h: 0.3 };
  return (
    <group position={[0, 0, 0.08]}>
      {/* Base with a keyboard deck and trackpad */}
      <RoundedBox args={[1.2, 0.045, 0.82]} radius={0.02} smoothness={3} position={[0, 0.0225, 0]}>
        <meshStandardMaterial {...M.aluminum} />
      </RoundedBox>
      <mesh position={[0, 0.0455, -0.075]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.0, 0.4]} />
        <meshStandardMaterial color="#8E949B" metalness={0.7} roughness={0.4} />
      </mesh>
      <Parts at={KEYS}>
        <boxGeometry args={[0.062, 0.012, 0.062]} />
        <meshStandardMaterial color="#1C1D21" roughness={0.6} />
      </Parts>
      <mesh position={[0, 0.052, 0.096]}>
        <boxGeometry args={[0.4, 0.012, 0.062]} />
        <meshStandardMaterial color="#1C1D21" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.0458, 0.27]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.44, 0.2]} />
        <meshStandardMaterial color="#B3B8BE" metalness={0.6} roughness={0.25} />
      </mesh>
      {/* Hinge */}
      <mesh position={[0, 0.05, -0.4]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.018, 0.018, 1.0, 12]} />
        <meshStandardMaterial {...M.darkMetal} />
      </mesh>
      {/* Lid, open, showing the call */}
      <group position={[0, 0.05, -0.41]} rotation={[-0.26, 0, 0]}>
        <RoundedBox args={[1.2, 0.8, 0.025]} radius={0.02} smoothness={3} position={[0, 0.4, 0]}>
          <meshStandardMaterial {...M.aluminum} />
        </RoundedBox>
        <mesh position={[0, 0.4, 0.0135]}>
          <planeGeometry args={[1.16, 0.76]} />
          <meshBasicMaterial color="#050506" />
        </mesh>
        <mesh position={[0, 0.775, 0.014]}>
          <circleGeometry args={[0.008, 12]} />
          <meshBasicMaterial color="#1B1E25" />
        </mesh>
        <group position={[0, 0.42, 0.015]}>
          <mesh>
            <planeGeometry args={[1.1, 0.66]} />
            <meshBasicMaterial color={lit ? "#12151B" : DARK_SCREEN} toneMapped={false} />
          </mesh>
          {lit &&
            [0, 1, 2, 3].map((i) => {
              const x = (i % 2 === 0 ? -1 : 1) * (tile.w / 2 + 0.01);
              const y = (i < 2 ? 1 : -1) * (tile.h / 2 + 0.01) + 0.015;
              // A squeezed call freezes: the faces go gray and dim.
              const face = ok ? FACE_TONES[i] : "#4C4F55";
              const shirt = ok ? SHIRTS[i] : "#3A3C41";
              return (
                <group key={i} position={[x, y, 0.001]}>
                  <mesh>
                    <planeGeometry args={[tile.w, tile.h]} />
                    <meshBasicMaterial color={ok ? "#2A2F39" : "#1E2026"} toneMapped={false} />
                  </mesh>
                  <mesh position={[0, -tile.h / 2, 0.001]}>
                    <circleGeometry args={[0.1, 24, 0, Math.PI]} />
                    <meshBasicMaterial color={shirt} toneMapped={false} />
                  </mesh>
                  <mesh position={[0, 0.02, 0.001]}>
                    <circleGeometry args={[0.055, 24]} />
                    <meshBasicMaterial color={face} toneMapped={false} />
                  </mesh>
                </group>
              );
            })}
          {/* The person talking gets a lit frame */}
          {lit && <TileFrame w={tile.w} h={tile.h} at={[-(tile.w / 2 + 0.01), tile.h / 2 + 0.025, 0.002]} color={lit} />}
          {/* A frozen call: the faces stop and a wheel spins over them */}
          {lit && !ok && (
            <group position={[0, 0.015, 0.004]}>
              <Spinner radius={0.07} reducedMotion={reducedMotion} />
            </group>
          )}
          {/* Call controls along the bottom */}
          {lit &&
            [-0.09, -0.03, 0.03, 0.09].map((x, i) => (
              <mesh key={x} position={[x, -0.3, 0.002]}>
                <circleGeometry args={[0.016, 16]} />
                <meshBasicMaterial color={i === 3 ? glow(lit, 1.2) : "#5A606C"} toneMapped={false} />
              </mesh>
            ))}
        </group>
      </group>
    </group>
  );
}

function TileFrame({ w, h, at, color }: { w: number; h: number; at: V3; color: string }) {
  const t = 0.008;
  const bars: { p: V3; s: [number, number] }[] = [
    { p: [0, h / 2, 0], s: [w, t] },
    { p: [0, -h / 2, 0], s: [w, t] },
    { p: [-w / 2, 0, 0], s: [t, h] },
    { p: [w / 2, 0, 0], s: [t, h] },
  ];
  return (
    <group position={at}>
      {bars.map((b, i) => (
        <mesh key={i} position={b.p}>
          <planeGeometry args={b.s} />
          <meshBasicMaterial color={glow(color, 1.5)} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * Gaming headset on its stand
 * ------------------------------------------------------------------------- */

export function HeadsetOnStand({ lit }: GadgetProps) {
  const bandY = 0.66;
  const r = 0.3;
  return (
    <group>
      {/* Stand: weighted base, post, padded cradle */}
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[0.24, 0.26, 0.04, 40]} />
        <meshStandardMaterial {...M.darkMetal} />
      </mesh>
      <mesh position={[0, 0.48, 0]}>
        <cylinderGeometry args={[0.022, 0.026, 0.9, 12]} />
        <meshStandardMaterial {...M.aluminum} />
      </mesh>
      <RoundedBox args={[0.09, 0.03, 0.14]} radius={0.012} position={[0, 0.935, 0]}>
        <meshStandardMaterial {...M.blackPlastic} />
      </RoundedBox>
      {/* Headband: steel band with a padded top */}
      <mesh position={[0, bandY, 0]}>
        <torusGeometry args={[r, 0.014, 8, 48, Math.PI]} />
        <meshStandardMaterial {...M.steel} />
      </mesh>
      {/* The padded arc, turned so it sits centered on top */}
      <mesh position={[0, bandY, 0]} rotation={[0, 0, Math.PI * 0.2]}>
        <torusGeometry args={[r - 0.012, 0.03, 10, 40, Math.PI * 0.6]} />
        <meshStandardMaterial color="#202125" roughness={0.85} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * r, bandY - 0.13, 0]}>
          {/* Yoke from band to cup */}
          <mesh position={[0, 0.08, 0]}>
            <boxGeometry args={[0.02, 0.14, 0.05]} />
            <meshStandardMaterial {...M.darkMetal} />
          </mesh>
          {/* Ear cup, cushion on the inside, lit ring outside */}
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.15, 0.15, 0.09, 36]} />
            <meshStandardMaterial {...M.blackPlastic} />
          </mesh>
          <mesh position={[-s * 0.055, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.11, 0.035, 12, 36]} />
            <meshStandardMaterial color="#2A2B30" roughness={0.95} />
          </mesh>
          <mesh position={[s * 0.0455, 0, 0]} rotation={[0, (s * Math.PI) / 2, 0]}>
            <ringGeometry args={[0.095, 0.115, 40]} />
            <LightMat lit={lit} strength={1.7} />
          </mesh>
        </group>
      ))}
      {/* Mic boom off the left cup */}
      <group position={[-r - 0.05, bandY - 0.17, 0.08]} rotation={[0.5, 0.25, 0]}>
        <mesh position={[0, -0.02, 0.1]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.01, 0.01, 0.22, 8]} />
          <meshStandardMaterial {...M.blackPlastic} />
        </mesh>
        <mesh position={[0, -0.02, 0.22]}>
          <sphereGeometry args={[0.024, 14, 12]} />
          <meshStandardMaterial color="#26272B" roughness={0.95} />
        </mesh>
      </group>
    </group>
  );
}

export function Gadget({ kind, ...rest }: GadgetProps & { kind: Activity["device"] }) {
  switch (kind) {
    case "console":
      return <Console {...rest} />;
    case "phone":
      return <PhoneOnStand {...rest} />;
    case "camera":
      return <CreatorRig {...rest} />;
    case "tv":
      return <TvOnStand {...rest} />;
    case "laptop":
      return <LaptopCall {...rest} />;
    case "headset":
      return <HeadsetOnStand {...rest} />;
  }
}
