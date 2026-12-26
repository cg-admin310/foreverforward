"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";
import { BUCKETS, levelOf } from "@/lib/lula/buckets";
import { BOTTOMS, SHOES, TOPS, type Look } from "@/lib/lula/catalog";
import { EXHIBITS } from "@/lib/lula/museum";
import type { Friend, Pose } from "@/lib/lula/room";
import { useLula } from "@/lib/lula/progress";
import { BENCHES, near, SPOTS, TREES, walk, type Place } from "@/lib/lula/world";
import { Sign } from "@/components/lula/sign";
import { Character } from "./character";

export interface Controls {
  /** Left/right and forward/back, -1 to 1. */
  x: number;
  y: number;
  /** Where the camera looks from. */
  yaw: number;
  /** Set to send the player somewhere. */
  jump: { x: number; z: number; face: number } | null;
}
export type View = "walk" | "watch" | "mirror";

const CLIPS = ["orbit", "ev", "gaming-pc", "hvac", "go-live", "electrical", "subnet-it", "low-voltage", "data-center"];
const CLIP_SECONDS = 24;

const Box = ({ at, size, color, glow }: { at: [number, number, number]; size: [number, number, number]; color: string; glow?: boolean }) => (
  <mesh position={at}>
    <boxGeometry args={size} />
    {glow ? <meshBasicMaterial color={color} toneMapped={false} /> : <meshLambertMaterial color={color} />}
  </mesh>
);

/** Every player sees the same clip at the same moment, because everyone reads it off the clock. */
function Screen() {
  const [video] = useState(() => {
    const v = document.createElement("video");
    v.muted = true;
    v.loop = true;
    v.playsInline = true;
    v.preload = "auto";
    return v;
  });
  const texture = useMemo(() => {
    const t = new THREE.VideoTexture(video);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [video]);
  useEffect(() => {
    let now = -1;
    const tune = () => {
      const s = Date.now() / 1000;
      const n = Math.floor(s / CLIP_SECONDS) % CLIPS.length;
      if (n !== now) {
        now = n;
        // eslint-disable-next-line react-hooks/immutability -- three.js and media objects are changed in place
        video.src = `/videos/proving-ground/${CLIPS[n]}.mp4`;
        void video.play().catch(() => {});
      } else if (video.duration && Math.abs(video.currentTime - (s % video.duration)) > 0.6 && Math.abs(video.currentTime - (s % video.duration)) < video.duration - 0.6) video.currentTime = s % video.duration;
    };
    tune();
    const id = setInterval(tune, 2000);
    return () => {
      clearInterval(id);
      video.pause();
      video.removeAttribute("src");
      video.load();
      texture.dispose();
    };
  }, [video, texture]);
  return (
    <mesh position={[0, 6.3, -31.3]}>
      <planeGeometry args={[19.2, 10.8]} />
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  );
}

function Theater() {
  return (
    <group>
      <Box at={[0, 6.6, -32]} size={[26, 13.2, 1.2]} color="#7A2036" />
      <Box at={[-13, 5, -27]} size={[1, 10, 10]} color="#8E2A41" />
      <Box at={[13, 5, -27]} size={[1, 10, 10]} color="#8E2A41" />
      <Box at={[0, 6.3, -31.38]} size={[20, 11.6, 0.1]} color="#0A1533" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, -26.6]}>
        <planeGeometry args={[25, 11]} />
        <meshLambertMaterial color="#4A1526" />
      </mesh>
      <Sign text="THEATER" width={13} height={2} color="#FFC93C" size={0.85} position={[0, 14.4, -31.3]} />
      {[-24, -21.5].map((z) =>
        [-8.8, -7.1, -5.4, -3.7, 3.7, 5.4, 7.1, 8.8].map((x) => (
          <group key={`${x}${z}`} position={[x, 0, z]}>
            <Box at={[0, 0.45, 0]} size={[1.4, 0.35, 1]} color="#FF6B4A" />
            <Box at={[0, 0.95, 0.45]} size={[1.4, 1.1, 0.25]} color="#E2553A" />
          </group>
        ))
      )}
      <Screen />
    </group>
  );
}

const CAB = ["#FF6B4A", "#FFC93C", "#19C3A6", "#6F9BFF", "#FF8FC0", "#FFC93C", "#19C3A6"];
function Arcade() {
  return (
    <group>
      <Box at={[32, 4, 0]} size={[1.2, 8, 24]} color="#24407F" />
      <Box at={[27, 4, -12]} size={[10, 8, 1]} color="#1B3270" />
      <Box at={[27, 4, 12]} size={[10, 8, 1]} color="#1B3270" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[27, 0.02, 0]}>
        <planeGeometry args={[10, 23]} />
        <meshLambertMaterial color="#101E4A" />
      </mesh>
      {[-9, -3, 3, 9].map((z) => (
        <Box key={z} at={[27, 0.05, z]} size={[9.6, 0.04, 0.18]} color="#6F9BFF" glow />
      ))}
      <Sign text="ARCADE" width={12} height={2} color="#19C3A6" size={0.9} position={[31.3, 6.6, 0]} rotation={[0, -Math.PI / 2, 0]} />
      {CAB.map((c, i) => (
        <group key={i} position={[29.8, 0, (i - 3) * 3]}>
          <Box at={[0, 0.8, 0]} size={[1.7, 1.6, 1.7]} color={c} />
          <Box at={[0.45, 2.4, 0]} size={[0.9, 1.7, 1.7]} color={c} />
          <Box at={[-0.04, 2.45, 0]} size={[0.1, 1.15, 1.35]} color="#0A1533" />
          <Box at={[-0.1, 2.45, 0]} size={[0.02, 0.85, 1.05]} color={i % 2 ? "#FFFFFF" : "#8FF5E2"} glow />
          <Box at={[-0.1, 3.4, 0]} size={[1.2, 0.4, 1.7]} color="#FFFFFF" glow />
          <Box at={[-0.6, 1.66, 0]} size={[0.6, 0.08, 1.5]} color="#0A1533" />
          <mesh position={[-0.6, 1.8, 0.35]}>
            <sphereGeometry args={[0.1, 10, 8]} />
            <meshBasicMaterial color="#FF4B3A" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Frame({ i }: { i: number }) {
  const e = EXHIBITS[i];
  return (
    <group position={[-31.3, 3.1, (i - 3) * 3.25]} rotation={[0, Math.PI / 2, 0]}>
      <Box at={[0, 0, -0.06]} size={[2.75, 3.4, 0.1]} color="#0F1E45" />
      <mesh>
        <planeGeometry args={[2.5, 3.15]} />
        <meshBasicMaterial color={e.color} toneMapped={false} />
      </mesh>
      {e.image ? <Picture src={e.image} /> : <Sign text={e.year} width={2.3} height={1.3} size={0.8} position={[0, 0.35, 0.02]} />}
      <Sign text={e.name} width={2.3} height={0.42} size={0.7} position={[0, -1.25, 0.02]} />
    </group>
  );
}
function Picture({ src }: { src: string }) {
  const t = useTexture(src, (x) => void (x.colorSpace = THREE.SRGBColorSpace));
  const img = t.image as HTMLImageElement;
  const k = Math.min(2.2 / img.width, 1.95 / img.height);
  return (
    <mesh position={[0, 0.3, 0.02]}>
      <planeGeometry args={[img.width * k, img.height * k]} />
      <meshBasicMaterial map={t} transparent toneMapped={false} />
    </mesh>
  );
}
function Gallery() {
  return (
    <group>
      <Box at={[-32, 4, 0]} size={[1.2, 8, 24]} color="#F3F5FA" />
      <Box at={[-27, 4, -12]} size={[10, 8, 1]} color="#DDE4F4" />
      <Box at={[-27, 4, 12]} size={[10, 8, 1]} color="#DDE4F4" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-27, 0.02, 0]}>
        <planeGeometry args={[10, 23]} />
        <meshLambertMaterial color="#C9A77A" />
      </mesh>
      <Box at={[-27, 0.45, 0]} size={[1.6, 0.4, 4.4]} color="#0F1E45" />
      <Sign text="GALLERY" width={12} height={1.7} color="#0F1E45" size={0.9} position={[-31.3, 6.4, 0]} rotation={[0, Math.PI / 2, 0]} />
      {EXHIBITS.map((e, i) => (
        <Suspense key={e.id} fallback={null}>
          <Frame i={i} />
        </Suspense>
      ))}
    </group>
  );
}

function Shop() {
  return (
    <group>
      <Box at={[0, 4, 32]} size={[22, 8, 1.2]} color="#19A78E" />
      <Box at={[-11, 4, 27.5]} size={[1, 8, 9]} color="#128873" />
      <Box at={[11, 4, 27.5]} size={[1, 8, 9]} color="#128873" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 27]}>
        <planeGeometry args={[21, 10]} />
        <meshLambertMaterial color="#E8EEFB" />
      </mesh>
      <Sign text="SHOP" width={9} height={2} color="#FFFFFF" size={0.9} position={[0, 6.4, 31.3]} rotation={[0, Math.PI, 0]} />
      <Box at={[0, 2.4, 31.3]} size={[3.4, 4.6, 0.1]} color="#0F1E45" />
      <Box at={[0, 2.4, 31.22]} size={[3, 4.2, 0.06]} color="#BFE8FF" glow />
      {[-7, 7].map((x, s) => (
        <group key={x} position={[x, 0, 26.5]}>
          <Box at={[0, 1.9, 0]} size={[4, 0.1, 0.1]} color="#0F1E45" />
          {[-1.95, 1.95].map((k) => (
            <Box key={k} at={[k, 0.95, 0]} size={[0.1, 1.9, 0.1]} color="#0F1E45" />
          ))}
          {[-1.5, -0.9, -0.3, 0.3, 0.9, 1.5].map((k, i) => (
            <Box key={k} at={[k, 1.3, 0]} size={[0.4, 1, 0.7]} color={s ? [...BOTTOMS, ...SHOES][i % 7].color : TOPS[i].color} />
          ))}
        </group>
      ))}
    </group>
  );
}

/** The middle of the plaza: your five buckets, as full as they really are. */
function Fountain() {
  const { points } = useLula();
  return (
    <group>
      <mesh position={[0, 0.25, 0]}>
        <cylinderGeometry args={[3, 3.3, 0.5, 40]} />
        <meshLambertMaterial color="#F3F5FA" />
      </mesh>
      {BUCKETS.map((b, i) => {
        const a = (i / 5) * Math.PI * 2;
        const { into, need } = levelOf(points[b.id]);
        const fill = 0.15 + (1.2 * into) / need;
        return (
          <group key={b.id} position={[Math.sin(a) * 1.9, 0.5, Math.cos(a) * 1.9]}>
            <mesh position={[0, 0.85, 0]}>
              <cylinderGeometry args={[0.78, 0.55, 1.7, 24, 1, true]} />
              <meshLambertMaterial color="#C4CEE8" transparent opacity={0.45} side={THREE.DoubleSide} depthWrite={false} />
            </mesh>
            <mesh position={[0, fill / 2 + 0.03, 0]}>
              <cylinderGeometry args={[0.53 + 0.13 * fill, 0.52, fill, 24]} />
              <meshBasicMaterial color={b.color} toneMapped={false} />
            </mesh>
            <mesh position={[0, 1.7, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.78, 0.07, 8, 28]} />
              <meshLambertMaterial color={b.color} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function Grounds() {
  const bulbs = useMemo(() => {
    const out: [number, number, number][] = [];
    for (let k = 0; k < 4; k++) {
      const a = Math.PI / 4 + (k * Math.PI) / 2;
      const b = a + Math.PI / 2;
      // Pole to pole, high enough over the theater that nothing crosses the screen.
      for (let i = 0; i < 18; i++) {
        const t = i / 18;
        out.push([(Math.sin(a) * (1 - t) + Math.sin(b) * t) * 24, 15 - Math.sin(t * Math.PI) * 2.2, (Math.cos(a) * (1 - t) + Math.cos(b) * t) * 24]);
      }
    }
    return out;
  }, []);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[90, 48]} />
        <meshLambertMaterial color="#2C6E5C" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
        <circleGeometry args={[20, 64]} />
        <meshLambertMaterial color="#8E97C4" />
      </mesh>
      {[[9, 9.4, "#FFC93C"], [14, 14.3, "#C4CEE8"], [19.4, 20, "#5F6AA3"]].map(([a, b, c]) => (
        <mesh key={a} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
          <ringGeometry args={[a as number, b as number, 72]} />
          <meshLambertMaterial color={c as string} />
        </mesh>
      ))}
      {TREES.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 1.5, 0]}>
            <cylinderGeometry args={[0.22, 0.32, 3, 7]} />
            <meshLambertMaterial color="#5B3E33" />
          </mesh>
          {[[0, 4, 0, 1.9], [0.9, 3.4, 0.4, 1.2], [-0.8, 3.5, -0.5, 1.3]].map(([a, b, c, r], k) => (
            <mesh key={k} position={[a, b, c]}>
              <icosahedronGeometry args={[r, 1]} />
              <meshLambertMaterial color={(i + k) % 3 ? "#7D5CC6" : "#9474D8"} flatShading />
            </mesh>
          ))}
        </group>
      ))}
      {BENCHES.map(([x, z, r], i) => (
        <group key={i} position={[x, 0, z]} rotation={[0, r, 0]}>
          <Box at={[0, 0.5, 0]} size={[2.6, 0.14, 0.8]} color="#FFC93C" />
          <Box at={[-1, 0.22, 0]} size={[0.15, 0.45, 0.7]} color="#0F1E45" />
          <Box at={[1, 0.22, 0]} size={[0.15, 0.45, 0.7]} color="#0F1E45" />
        </group>
      ))}
      {[0, 1, 2, 3].map((k) => {
        const a = Math.PI / 4 + (k * Math.PI) / 2;
        return <Box key={k} at={[Math.sin(a) * 24, 7.5, Math.cos(a) * 24]} size={[0.25, 15, 0.25]} color="#0F1E45" />;
      })}
      {bulbs.map((p, i) => (
        <mesh key={i} position={p}>
          <sphereGeometry args={[0.18, 8, 6]} />
          <meshBasicMaterial color="#FFE3A3" toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

const Sky = () => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        vertexShader: "varying vec3 p; void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader:
          "varying vec3 p; void main(){float h=clamp(normalize(p).y*1.7+.06,0.,1.);vec3 a=vec3(1.,.56,.36),b=vec3(.55,.33,.62),c=vec3(.09,.15,.40);vec3 k=h<.3?mix(a,b,h/.3):mix(b,c,(h-.3)/.7);gl_FragColor=vec4(k,1.);}",
      }),
    []
  );
  useEffect(() => () => mat.dispose(), [mat]);
  return (
    <mesh material={mat}>
      <sphereGeometry args={[180, 32, 20]} />
    </mesh>
  );
};

function FriendBody({ friend, poses, line }: { friend: Friend; poses: React.RefObject<Map<string, Pose>>; line?: string }) {
  const g = useRef<THREE.Group>(null);
  const label = useRef<THREE.Group>(null);
  const walking = useRef(false);
  useFrame(({ camera }, dt) => {
    const p = poses.current.get(friend.id);
    const b = g.current!;
    b.visible = !!p;
    if (!p) return;
    walking.current = p.walking;
    const k = Math.hypot(p.x - b.position.x, p.z - b.position.z) > 8 ? 1 : Math.min(1, dt * 8);
    b.position.x += (p.x - b.position.x) * k;
    b.position.z += (p.z - b.position.z) * k;
    b.rotation.y += Math.atan2(Math.sin(p.r - b.rotation.y), Math.cos(p.r - b.rotation.y)) * k;
    label.current!.quaternion.copy(b.quaternion).invert().multiply(camera.quaternion);
  });
  return (
    <group ref={g} visible={false}>
      <Character look={friend.look} walking={walking} />
      <group ref={label} position={[0, 2.75, 0]}>
        <Sign text={friend.name} width={2.6} height={0.42} color="#FFFFFF" background="#0A1533" size={0.66} />
        {line && <Sign text={line} width={2.6} height={0.56} background="#FFFFFF" size={0.6} position={[0, 0.6, 0]} />}
      </group>
    </group>
  );
}

function Player({ look, controls, view, line, onNear, onMove }: { look: Look; controls: React.RefObject<Controls>; view: View; line?: string; onNear: (p: Place | null) => void; onMove: (p: Pose) => void }) {
  const g = useRef<THREE.Group>(null);
  const label = useRef<THREE.Group>(null);
  const walking = useRef(false);
  const at = useRef<Place | null>(null);
  const sent = useRef({ t: 0, x: 999, z: 999, w: false });
  const look3 = useRef(new THREE.Vector3(0, 1.6, 0));
  const { camera, size } = useThree();
  const want = useMemo(() => new THREE.Vector3(), []);
  const aim = useMemo(() => new THREE.Vector3(), []);
  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const c = controls.current;
    const b = g.current!;
    let snap = false;
    if (c.jump) {
      b.position.set(c.jump.x, 0, c.jump.z);
      b.rotation.y = c.jump.face;
      // eslint-disable-next-line react-hooks/immutability -- three.js and media objects are changed in place
      c.yaw = c.jump.face;
      c.jump = null;
      snap = true;
    }
    const m = Math.min(1, Math.hypot(c.x, c.y));
    walking.current = view === "walk" && m > 0.12;
    if (walking.current) {
      const dir = c.yaw + Math.atan2(-c.x, c.y);
      const [x, z] = walk(b.position.x, b.position.z, Math.sin(dir) * m * 7 * dt, Math.cos(dir) * m * 7 * dt);
      b.position.x = x;
      b.position.z = z;
      b.rotation.y += Math.atan2(Math.sin(dir - b.rotation.y), Math.cos(dir - b.rotation.y)) * Math.min(1, dt * 12);
    }
    const { x, z } = b.position;
    const tall = size.height > size.width;
    if (view === "watch") {
      want.set(0, 4.6, tall ? -6 : -17);
      aim.set(0, 6, -31);
    } else if (view === "mirror") {
      const r = b.rotation.y;
      const back = tall ? 6.2 : 3.4;
      want.set(x + Math.sin(r) * back, 1.7, z + Math.cos(r) * back);
      // Leave room for the panel: below on a phone, to the side on a computer.
      if (tall) aim.set(x, 0.15, z);
      else aim.set(x + Math.cos(r) * 1.1, 1.2, z - Math.sin(r) * 1.1);
    } else {
      const d = tall ? 8.5 : 7;
      want.set(x - Math.sin(c.yaw) * d, 3.9, z - Math.cos(c.yaw) * d);
      aim.set(x + Math.sin(c.yaw) * 2, 1.7, z + Math.cos(c.yaw) * 2);
    }
    const k = snap ? 1 : Math.min(1, dt * 7);
    camera.position.lerp(want, k);
    look3.current.lerp(aim, k);
    camera.lookAt(look3.current);
    label.current!.quaternion.copy(b.quaternion).invert().multiply(camera.quaternion);

    const here = near(x, z)?.id ?? null;
    if (here !== at.current) {
      at.current = here;
      onNear(here);
    }
    const s = sent.current;
    s.t += dt;
    const moved = Math.abs(x - s.x) + Math.abs(z - s.z) > 0.03 || s.w !== walking.current;
    if (s.t > 2 || (moved && s.t > 0.12)) {
      sent.current = { t: 0, x, z, w: walking.current };
      onMove({ x, z, r: Math.atan2(Math.sin(b.rotation.y), Math.cos(b.rotation.y)), walking: walking.current });
    }
  });
  return (
    <group ref={g} position={[0, 0, 9]} rotation={[0, Math.PI, 0]}>
      <Character look={look} walking={walking} />
      <group ref={label} position={[0, 3, 0]}>
        {line && <Sign text={line} width={2.3} height={0.5} background="#FFFFFF" size={0.6} />}
      </group>
    </group>
  );
}

export function CenterScene({ look, controls, view, friends, poses, lines, onNear, onMove, paused }: { look: Look; controls: React.RefObject<Controls>; view: View; friends: Friend[]; poses: React.RefObject<Map<string, Pose>>; lines: Record<string, string>; onNear: (p: Place | null) => void; onMove: (p: Pose) => void; paused: boolean }) {
  return (
    <Canvas dpr={[1, 1.75]} frameloop={paused ? "never" : "always"} camera={{ fov: 55, near: 0.1, far: 400, position: [0, 4, 16] }} aria-hidden>
      <Sky />
      <hemisphereLight args={["#D9D2FF", "#4B4A7C", 2.1]} />
      <directionalLight position={[-18, 26, 14]} intensity={1.7} color="#FFD2A6" />
      <Grounds />
      <Fountain />
      <Theater />
      <Arcade />
      <Gallery />
      <Shop />
      {SPOTS.map((s) => (
        <mesh key={s.id} rotation={[-Math.PI / 2, 0, 0]} position={[s.x, 0.03, s.z]}>
          <ringGeometry args={[1.1, 1.35, 40]} />
          <meshBasicMaterial color="#FFC93C" toneMapped={false} />
        </mesh>
      ))}
      {friends.map((f) => (
        <FriendBody key={f.id} friend={f} poses={poses} line={lines[f.id]} />
      ))}
      <Player look={look} controls={controls} view={view} line={lines.me} onNear={onNear} onMove={onMove} />
    </Canvas>
  );
}
