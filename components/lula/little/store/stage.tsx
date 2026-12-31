"use client";

// Inside a kid's store: the shelves, the counter, the register and whoever just
// walked in. Models: Franchise/launch_2027/keep_it_cool/art_02/store.py.

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { cash, PAINTS, shopName, type Coin, type Shop } from "@/lib/lula/little/store";
import { LostBot } from "@/components/lula/little/rescue/cast";
import { Model, useParts } from "@/components/lula/little/sync/lands";
import { frame, ToyCanvas, type StageProps } from "@/components/lula/little/sync/toy-kit";

const { damp } = THREE.MathUtils;
const TOP = 0.9;
/** Four across and two up, the same as the boards. */
const slot = (g: number): [number, number, number] => [-1.545 + (g % 4) * 1.03, g < 4 ? 1.85 : 1.15, -2.24];
const PER_SHELF = 6;

export interface StoreView {
  shop: Shop;
  /** How many of the extras they've earned. */
  extras: number;
  /** Who's at the counter. `turn` is new for every visitor. */
  visitor?: { who: number; turn: number; here: boolean; happy: boolean } | null;
  /** On the counter. `k` stays the same while it's there. */
  basket?: { k: number; g: number }[];
  /** How many of each thing are left. All full when it isn't given. */
  stock?: number[];
  tags?: { prices: number[]; coin: Coin };
  pay?: number[];
  /** The whole room, for the start page. */
  whole?: boolean;
}

function useWords(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, key: string) {
  const made = useMemo(() => {
    const c = document.createElement("canvas");
    [c.width, c.height] = [w, h];
    const g = c.getContext("2d")!;
    Object.assign(g, { textAlign: "center", textBaseline: "middle", lineJoin: "round" });
    draw(g);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useEffect(() => () => made.dispose(), [made]);
  return made;
}
const font = (px: number) => `700 ${px}px ${getComputedStyle(document.querySelector(".fac-omarian p") ?? document.body).fontFamily}`;

function Sign({ name }: { name: string }) {
  const map = useWords(1024, 200, (g) => {
    g.font = font(150);
    g.strokeStyle = "#101d38";
    g.lineWidth = 26;
    g.strokeText(name, 512, 108, 960);
    g.fillStyle = "#fffdf5";
    g.fillText(name, 512, 108, 960);
  }, name);
  return (
    <mesh position={[0, 3.08, -2.33]}>
      <planeGeometry args={[2.86, 0.56]} />
      <meshBasicMaterial map={map} transparent />
    </mesh>
  );
}
function Tag({ text, at }: { text: string; at: [number, number, number] }) {
  const map = useWords(160, 80, (g) => {
    g.fillStyle = "#fffdf5";
    g.fillRect(0, 0, 160, 80);
    g.fillStyle = "#101d38";
    g.font = font(62);
    g.fillText(text, 80, 44, 150);
  }, text);
  return (
    <mesh position={at}>
      <planeGeometry args={[0.32, 0.16]} />
      <meshBasicMaterial map={map} />
    </mesh>
  );
}

/** One thing flying off the shelf and onto the counter. */
function Item({ g, i, still }: { g: number; i: number; still: boolean }) {
  const kit = useParts("store");
  const me = useRef<THREE.Group>(null);
  const from = slot(g);
  const age = useRef(0);
  useFrame((_, dt) => {
    const step = Math.min(dt, 0.05);
    const p = me.current!.position;
    age.current += step;
    const to = [-1.62 + (i % 5) * 0.43, TOP, i < 5 ? 0.16 : -0.18];
    const k = still ? 99 : 9;
    p.x = damp(p.x, to[0], k, step);
    p.z = damp(p.z, to[2], k, step);
    p.y = damp(p.y, to[1] + (still ? 0 : Math.max(0, 0.5 - age.current) * 2.4), still ? 99 : 11, step);
  });
  return (
    <group ref={me} position={from} scale={0.94}>
      <Model parts={kit[`g${g}`]} />
    </group>
  );
}

const DOOR = -5.6;
function Visitor({ who, here, happy, still }: { who: number; here: boolean; happy: boolean; still: boolean }) {
  const kit = useParts("store");
  const me = useRef<THREE.Group>(null);
  const cheer = useRef(0);
  const wait = useRef(0);
  useFrame(({ clock }, dt) => {
    const step = Math.min(dt, 0.05);
    const g = me.current!;
    // It cheers with its bag for a moment before it goes.
    if (!here) wait.current += step;
    const to = here || (!still && wait.current < 1.1) ? -0.62 : DOOR;
    const was = g.position.x;
    g.position.x = still ? to : damp(was, to, here ? 3.4 : 2, step);
    const going = still ? 0 : (g.position.x - was) / step;
    g.rotation.y = damp(g.rotation.y, THREE.MathUtils.clamp(going * 0.7, -1.2, 1.2), 7, step);
    g.position.y = 0.4 + (still ? 0 : Math.abs(Math.sin(clock.elapsedTime * 7)) * Math.min(0.12, Math.abs(going) * 0.05));
    cheer.current = damp(cheer.current, happy ? 1 : 0, 5, step);
  });
  return (
    <group ref={me} position={[DOOR, 0.4, -0.95]} scale={1.08}>
      <LostBot who={who} cheer={cheer} still={still} />
      {happy && (
        <group position={[0.5, 0.42, 0.2]} scale={0.8}>
          <Model parts={kit.bag} />
        </group>
      )}
    </group>
  );
}

function Clock({ parts }: { parts: Parameters<typeof Model>[0]["parts"] }) {
  const big = useRef<THREE.Mesh>(null);
  const small = useRef<THREE.Mesh>(null);
  useFrame(() => {
    const d = new Date();
    const m = d.getMinutes() + d.getSeconds() / 60;
    big.current!.rotation.z = -(m / 60) * Math.PI * 2;
    small.current!.rotation.z = -(((d.getHours() % 12) + m / 60) / 12) * Math.PI * 2;
  });
  const hand = (len: number, w: number) => new THREE.PlaneGeometry(w, len).translate(0, len / 2 - 0.03, 0);
  const shapes = useMemo(() => [hand(0.27, 0.035), hand(0.18, 0.05)], []);
  return (
    <group position={[2.95, 3.3, -2.5]}>
      <group rotation={[Math.PI / 2, 0, 0]} scale={0.38}>
        <Model parts={parts} />
      </group>
      <mesh position={[0, 0, 0.02]}>
        <circleGeometry args={[0.32, 40]} />
        <meshBasicMaterial color="#fffdf5" />
      </mesh>
      {shapes.map((s, i) => (
        <mesh key={i} ref={i ? small : big} geometry={s} position={[0, 0, 0.03 + i * 0.005]}>
          <meshBasicMaterial color={i ? "#b8432b" : "#101d38"} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
}

function Scene({ shop, extras, visitor, basket = [], stock, tags, pay = [], whole = false, still }: StoreView & { still: boolean }) {
  const kit = useParts("store");
  const paint = useMemo(() => new THREE.MeshStandardMaterial({ color: PAINTS[shop.paint][1], roughness: 0.5, envMapIntensity: 0.35 }), [shop.paint]);
  useEffect(() => () => paint.dispose(), [paint]);
  useFrame(({ camera, size }) => {
    const wide = size.width / size.height > 1.5;
    if (whole) frame(camera, size, wide ? 6.4 : 4, wide ? 3.5 : 3.7, wide ? 2.2 : 2.35, 0.08);
    else frame(camera, size, 3.75, 2.75, 1.7, 0.12);
  });
  return (
    <>
      <hemisphereLight args={["#ffffff", "#d9a06c", 0.26]} />
      <directionalLight position={[-2.5, 5, 5]} intensity={0.78} color="#fff1d6" />
      {/* The wall and the floor keep going, however wide the window is. */}
      <mesh position={[0, 2.2, -2.62]}>
        <planeGeometry args={[40, 14]} />
        <meshStandardMaterial color="#f8e2b4" roughness={0.75} envMapIntensity={0.35} />
      </mesh>
      <mesh position={[0, -0.11, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[40, 12]} />
        <meshStandardMaterial color="#e9b877" roughness={0.6} envMapIntensity={0.35} />
      </mesh>
      <Model parts={kit.room} />
      <Model parts={kit.shelves} />
      <Model parts={kit.counter} />
      <Model parts={kit.trim_counter} every={paint} />
      <Model parts={kit.trim_sign} every={paint} />
      <Model parts={kit.sign} />
      <Sign name={shopName(shop)} />
      <group position={[1.42, TOP, -0.02]}>
        <Model parts={kit.register} />
      </group>
      {Array.from({ length: 8 }, (_, g) => {
        const [x, y, z] = slot(g);
        const n = Math.min(PER_SHELF, stock ? stock[g] : PER_SHELF);
        return (
          <group key={g} position={[x, y, z]}>
            {Array.from({ length: n }, (_, i) => (
              <group key={i} position={[((i % 3) - 1) * 0.3, 0, i < 3 ? 0.12 : -0.12]} scale={0.68}>
                <Model parts={kit[`g${g}`]} />
              </group>
            ))}
            {tags && <Tag text={cash(tags.prices[g], tags.coin)} at={[0, -0.05, 0.31]} />}
          </group>
        );
      })}
      {basket.map((b, i) => (
        <Item key={b.k} g={b.g} i={i} still={still} />
      ))}
      {pay.map((p, i) => (
        <group key={i} position={[0.62 + (i % 4) * 0.12, TOP + i * 0.004, 0.2 - Math.floor(i / 4) * 0.16]} rotation={[0, (i % 3) * 0.2 - 0.2, 0]}>
          <Model parts={tags?.coin === "cents" && p < 100 ? kit.coin : kit.note} />
        </group>
      ))}
      {visitor && <Visitor key={visitor.turn} {...visitor} still={still} />}

      {extras > 0 && (
        <group position={[-2.66, 0.9, -1.7]}>
          <Model parts={kit.e0} />
        </group>
      )}
      {extras > 1 && (
        <group position={[0, 3.66, -1.9]}>
          <Model parts={kit.e1} />
        </group>
      )}
      {extras > 2 && <Clock parts={kit.e2} />}
      {extras > 3 && (
        <group position={[1.82, 2.62, -2.2]}>
          <Model parts={kit.e3} />
        </group>
      )}
      {extras > 4 && (
        <group position={[2.72, 0.95, -2.1]}>
          <Model parts={kit.e4} />
        </group>
      )}
      {[[-2.66, extras > 0, -1.7], [2.72, extras > 4, -2.1]].map(
        ([x, on, z]) =>
          on && (
            <mesh key={String(x)} position={[x as number, 0.46, z as number]}>
              <boxGeometry args={[0.9, 0.9, 0.5]} />
              <meshStandardMaterial color="#c98a4c" roughness={0.65} envMapIntensity={0.35} />
            </mesh>
          )
      )}
    </>
  );
}

export default function StoreStage({ awake, onReady, ...props }: StoreView & StageProps) {
  return (
    <ToyCanvas awake={awake} onReady={onReady}>
      <Scene {...props} />
    </ToyCanvas>
  );
}
