"use client";

// Inside the Center: the game room, the mall, the theater and the museum.

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";
import { ART } from "@/lib/lula/art";
import { BOTTOMS, game, JETS, SHOES, START_LOOK, TOPS } from "@/lib/lula/catalog";
import { bucket } from "@/lib/lula/buckets";
import { EXHIBITS, type Exhibit } from "@/lib/lula/museum";
import type { Reward } from "@/lib/lula/rewards";
import { drawShow, HOUSES, onNow, type Show } from "@/lib/lula/shows";
import { ART_WALL, MAKER_WALL, SEATS, THEATERS, type Cabinet, type Hang, type TheaterId } from "@/lib/lula/world";
import { Sign } from "@/components/lula/sign";
import { Box, Doorway, Floor, Room, type V3 } from "./build";
import { Character } from "./character";
import { Flame } from "./flames";

const Lights = ({ sky = "#FFFFFF", ground = "#6A6F92", power = 2.4 }: { sky?: string; ground?: string; power?: number }) => (
  <>
    <hemisphereLight args={[sky, ground, power]} />
    <directionalLight position={[6, 14, 9]} intensity={1.2} />
  </>
);
/** An empty texture still needs cleaning up. */
function useMade(make: () => THREE.Texture, on: unknown[]) {
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the caller lists what it draws from
  const t = useMemo(make, on);
  useEffect(() => () => t.dispose(), [t]);
  return t;
}

/* ---------- The game room ---------- */

/** The game's own picture, from the drawing the page keeps for the arcade. */
function CabScreen({ id, color }: { id: string; color: string }) {
  const [map, setMap] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    const svg = document.querySelector(`#cab-art-${CSS.escape(id)} svg`)?.cloneNode(true) as SVGElement | undefined;
    if (!svg) return;
    svg.setAttribute("width", "400");
    svg.setAttribute("height", "220");
    let made: THREE.CanvasTexture | null = null;
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      [c.width, c.height] = [400, 220];
      const g = c.getContext("2d")!;
      g.fillStyle = color;
      g.fillRect(0, 0, 400, 220);
      g.drawImage(img, 0, 0, 400, 220);
      made = new THREE.CanvasTexture(c);
      made.colorSpace = THREE.SRGBColorSpace;
      setMap(made);
    };
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(svg))}`;
    return () => {
      img.onload = null;
      made?.dispose();
    };
  }, [id, color]);
  return (
    <mesh position={[0, 1.95, 0.36]} rotation={[-0.16, 0, 0]}>
      <planeGeometry args={[1.5, 0.95]} />
      {map ? <meshBasicMaterial key="on" map={map} toneMapped={false} /> : <meshBasicMaterial key="off" color={color} toneMapped={false} />}
    </mesh>
  );
}
function Cab({ c, name, price, color, near }: { c: Cabinet; name: string; price: number; color: string; near: boolean }) {
  return (
    <group position={[c.x, 0, c.z]} rotation={[0, c.face + Math.PI, 0]}>
      <Box at={[0, 0.65, 0]} size={[1.9, 1.3, 1.2]} color={color} />
      <Box at={[0, 2, -0.2]} size={[1.9, 1.5, 0.9]} color="#0A1533" />
      {[-0.93, 0.93].map((x) => (
        <Box key={x} at={[x, 1.75, 0]} size={[0.09, 3.5, 1.3]} color={color} />
      ))}
      <CabScreen id={c.id} color={color} />
      <group position={[0, 1.33, 0.62]} rotation={[0.28, 0, 0]}>
        <Box at={[0, 0, 0]} size={[1.76, 0.1, 0.52]} color="#1B2550" />
        <mesh position={[-0.45, 0.16, 0]}>
          <cylinderGeometry args={[0.03, 0.03, 0.24, 8]} />
          <meshLambertMaterial color="#C4CEE8" />
        </mesh>
        <mesh position={[-0.45, 0.3, 0]}>
          <sphereGeometry args={[0.09, 12, 10]} />
          <meshLambertMaterial color="#FF4B3A" />
        </mesh>
        {[0.15, 0.4, 0.65].map((x, i) => (
          <mesh key={x} position={[x, 0.07, 0]}>
            <cylinderGeometry args={[0.08, 0.08, 0.05, 14]} />
            <meshBasicMaterial color={["#FFC93C", "#5CF2D6", "#FF8FC0"][i]} toneMapped={false} />
          </mesh>
        ))}
      </group>
      <Box at={[0, 3.12, 0.12]} size={[1.9, 0.78, 1.1]} color={near ? "#FFC93C" : "#FFFFFF"} glow />
      <Sign text={name.toUpperCase()} width={1.8} height={0.44} size={0.66} position={[0, 3.21, 0.68]} />
      <Sign text={price ? `${price} points` : "Free, and pays you"} width={1.7} height={0.24} size={0.78} position={[0, 2.9, 0.68]} />
      {near && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 1.9]}>
          <ringGeometry args={[0.85, 1.02, 40]} />
          <meshBasicMaterial color="#FFC93C" toneMapped={false} />
        </mesh>
      )}
    </group>
  );
}
export interface CabInfo extends Cabinet {
  name: string;
  price: number;
}
export function CabinetRoom({ cabs, near }: { cabs: CabInfo[]; near: string | null }) {
  return (
    <>
      <color attach="background" args={["#0B0E26"]} />
      <Lights sky="#DADBFF" ground="#4B3170" power={2.1} />
      <Room w={15.6} d={10.4} h={6.5} wall="#2B1F57" side="#33246A" floor="#15173A" trim="#FF8FC0" />
      {[-10, -5, 0, 5, 10].map((x, i) => (
        <Floor key={x} at={[x, 0.012, 0]} size={[0.14, 20]} color={i % 2 ? "#5CF2D6" : "#FF6B4A"} />
      ))}
      <Sign text="PICK A CABINET" width={10} height={1.2} color="#FFC93C" size={0.9} position={[0, 5.3, -10.3]} />
      <Sign text="MADE BY PLAYERS" width={7} height={0.9} color="#5CF2D6" size={0.85} position={[-15.5, 4.8, 0]} rotation={[0, Math.PI / 2, 0]} />
      <Sign text="MADE BY PLAYERS" width={7} height={0.9} color="#5CF2D6" size={0.85} position={[15.5, 4.8, 0]} rotation={[0, -Math.PI / 2, 0]} />
      {cabs.map((c) => (
        <Cab key={c.id} c={c} name={c.name} price={c.price} color={bucket(game(c.id)?.bucket ?? "mind").color} near={near === `cab:${c.id}`} />
      ))}
      <Doorway at={[0, 0, 10.3]} turn={Math.PI} color="#8FF5E2" />
    </>
  );
}

/* ---------- The mall ---------- */

const STILL = { current: false };
function Rack({ at, turn = 0, items }: { at: V3; turn?: number; items: { color: string; ink?: string }[] }) {
  return (
    <group position={at} rotation={[0, turn, 0]}>
      <Box at={[0, 1.95, 0]} size={[items.length * 0.62 + 0.4, 0.08, 0.08]} color="#C4CEE8" />
      {[-1, 1].map((s) => (
        <Box key={s} at={[(s * (items.length * 0.62 + 0.3)) / 2, 0.98, 0]} size={[0.08, 1.95, 0.08]} color="#C4CEE8" />
      ))}
      {items.map((it, i) => (
        <group key={i} position={[(i - (items.length - 1) / 2) * 0.62, 1.3, 0]}>
          <Box at={[0, 0, 0]} size={[0.46, 0.95, 0.5]} color={it.color} />
          {it.ink && <Box at={[0, 0.1, 0.26]} size={[0.3, 0.12, 0.03]} color={it.ink} />}
        </group>
      ))}
    </group>
  );
}
/** Somebody standing in the window, wearing it. */
function Model({ at, turn = 0, look }: { at: V3; turn?: number; look: Partial<typeof START_LOOK> }) {
  return (
    <group position={at} rotation={[0, turn, 0]}>
      <mesh position={[0, 0.1, 0]}>
        <cylinderGeometry args={[0.7, 0.8, 0.2, 28]} />
        <meshLambertMaterial color="#FFFFFF" />
      </mesh>
      <group position={[0, 0.2, 0]}>
        <Character look={{ ...START_LOOK, ...look }} walking={STILL} />
      </group>
    </group>
  );
}
function Photo({ src }: { src: string }) {
  const [map, setMap] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    let live = true;
    let made: THREE.Texture | null = null;
    new THREE.TextureLoader().setCrossOrigin("anonymous").load(src, (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      if (!live) return t.dispose();
      made = t;
      setMap(t);
    });
    return () => {
      live = false;
      made?.dispose();
    };
  }, [src]);
  if (!map) return null;
  return (
    <mesh position={[0, 0.16, 0.06]}>
      <planeGeometry args={[1.3, 0.98]} />
      <meshBasicMaterial map={map} toneMapped={false} />
    </mesh>
  );
}
export function MallRoom({ rewards }: { rewards: Reward[] }) {
  const store = (name: string, at: V3, turn: number, w: number, color: string) => (
    <group position={at} rotation={[0, turn, 0]}>
      <Box at={[0, 2.4, -0.06]} size={[w, 4.8, 0.1]} color={color} />
      <Box at={[0, 4.6, 0.1]} size={[w, 0.9, 0.3]} color="#0F1E45" />
      <Sign text={name} width={w * 0.8} height={0.7} color="#FFFFFF" size={0.85} position={[0, 4.6, 0.27]} />
    </group>
  );
  return (
    <>
      <color attach="background" args={["#0E3B38"]} />
      <Lights sky="#FFFFFF" ground="#9FB6B0" />
      <Room w={19.6} d={12} h={7} wall="#D8F0EA" side="#C6E6DF" floor="#F0F3FA" trim="#19A78E" />
      {[-12, -4, 4, 12].map((x) => (
        <Floor key={x} at={[x, 0.012, 1]} size={[0.1, 20]} color="#CBD5EA" />
      ))}
      {store("TOPS AND PANTS", [-9.5, 0, -11.85], 0, 11, "#FFE3D8")}
      {store("REWARD CENTER", [0, 0, -11.8], 0, 7.6, "#FFC93C")}
      {store("SHOES", [9.5, 0, -11.85], 0, 11, "#DDE8FF")}
      {store("EXTRAS", [-19.4, 0, 1], Math.PI / 2, 11, "#EBDDFF")}
      {store("FLIGHT TRAILS", [19.4, 0, 1], -Math.PI / 2, 11, "#DDF7EC")}

      <Rack at={[-12, 0, -10.6]} items={TOPS.slice(1, 6)} />
      <Rack at={[-7.4, 0, -10.6]} items={TOPS.slice(8, 14)} />
      <Model at={[-13.6, 0, -8.4]} turn={0.4} look={{ skin: 4, hair: 4, top: 9, bottom: 2, shoes: 3 }} />
      <Model at={[-5.6, 0, -8.6]} turn={-0.3} look={{ skin: 4, hair: 0, top: 13, bottom: 6, shoes: 6, extra: 8 }} />

      {[0, 1, 2].map((row) => (
        <group key={row} position={[9.5, 0.6 + row * 1, -10.8]}>
          <Box at={[0, 0, 0]} size={[8.6, 0.1, 1]} color="#FFFFFF" />
          {SHOES.slice(row * 3, row * 3 + 3).flatMap((s, i) =>
            [-0.22, 0.22].map((x) => (
              <group key={`${i}${x}`} position={[(i - 1) * 2.5 + x, 0.22, 0.05]}>
                <Box at={[0, 0, 0]} size={[0.32, 0.24, 0.62]} color={s.color} />
                <Box at={[0, 0.2, -0.16]} size={[0.3, 0.2, 0.3]} color={s.color} />
                <Box at={[0, -0.12, 0]} size={[0.35, 0.08, 0.66]} color="#0F1E45" />
              </group>
            ))
          )}
        </group>
      ))}

      {[[-1.5, 1], [0.2, 2], [1.9, 6], [-3.2, 7], [3.6, 4]].map(([z, extra], i) => (
        <group key={extra} position={[-18.3, 0, 1 + z]}>
          <Box at={[0, 0.55, 0]} size={[1.1, 1.1, 1]} color={i % 2 ? "#9474D8" : "#7D5CC6"} />
          <group position={[0, -0.42, 0]} rotation={[0, Math.PI / 2, 0]}>
            <mesh position={[0, 1.83, 0]}>
              <sphereGeometry args={[0.26, 16, 12]} />
              <meshLambertMaterial color="#F3F5FA" />
            </mesh>
            <Extra n={extra} />
          </group>
        </group>
      ))}
      {JETS.map((_, i) => (
        <group key={i} position={[18.2, 0, 1 + (i - 2) * 2]} rotation={[0, Math.PI / 2, 0]}>
          <Box at={[0, 0.35, -0.3]} size={[1, 0.7, 0.9]} color="#0F1E45" />
          {[-0.2, 0.2].map((x) => (
            <group key={x} position={[x, 2, 0.1]}>
              <mesh position={[0, 0.08, 0]}>
                <cylinderGeometry args={[0.1, 0.14, 0.2, 14]} />
                <meshLambertMaterial color="#F3F5FA" />
              </mesh>
              <Flame trail={i} size={1.9} />
            </group>
          ))}
        </group>
      ))}

      {/* Real things, on their own shelf. */}
      <group position={[0, 0, -10.7]}>
        <Box at={[0, 0.5, 0]} size={[7, 1, 1.2]} color="#0F1E45" />
        <Box at={[0, 1.04, 0]} size={[7.2, 0.1, 1.4]} color="#FFF6DC" />
        <Box at={[0, 2.3, -0.5]} size={[7.2, 0.1, 0.9]} color="#FFF6DC" />
        {(rewards.length ? rewards.slice(0, 6) : [null, null, null]).map((r, i, all) => {
          const per = all.length > 3 ? 3 : all.length;
          const at: V3 = [(i % 3 - (Math.min(per, all.length - Math.floor(i / 3) * 3) - 1) / 2) * 2.2, i < 3 ? 1.72 : 2.95, i < 3 ? 0.1 : -0.4];
          return (
            <group key={r?.id ?? i} position={at}>
              {r ? (
                <>
                  <Box at={[0, 0, 0]} size={[1.5, 1.2, 0.1]} color="#FFFFFF" />
                  {r.photo && <Photo src={r.photo} />}
                  <Sign text={r.title} width={1.4} height={0.22} size={0.8} position={[0, r.photo ? -0.46 : 0.12, 0.07]} />
                  {!r.photo && <Sign text={`${r.points.toLocaleString("en-US")} points`} width={1.3} height={0.26} size={0.7} position={[0, -0.22, 0.07]} />}
                </>
              ) : (
                <group position={[0, -0.24, 0]}>
                  <Box at={[0, 0, 0]} size={[0.8, 0.8, 0.8]} color={["#FF6B4A", "#19C3A6", "#6F9BFF"][i]} />
                  <Box at={[0, 0, 0]} size={[0.16, 0.82, 0.82]} color="#FFF6DC" />
                  <Box at={[0, 0, 0]} size={[0.82, 0.82, 0.16]} color="#FFF6DC" />
                </group>
              )}
            </group>
          );
        })}
      </group>

      {/* The mirror stand in the middle. */}
      <group position={[0, 0, 1]}>
        <mesh position={[0, 0.2, 0]}>
          <cylinderGeometry args={[1.6, 1.8, 0.4, 36]} />
          <meshLambertMaterial color="#19A78E" />
        </mesh>
        <Model at={[0, 0.4, 0]} look={{ skin: 3, hair: 1, top: 7, bottom: 5, shoes: 2, extra: 6 }} />
      </group>
      {BOTTOMS.slice(3).map((b, i) => (
        <Box key={b.name} at={[-15.9 + i * 0.6, 1, -9.4]} size={[0.5, 0.8, 0.4]} color={b.color} />
      ))}
      <Doorway at={[0, 0, 11.9]} turn={Math.PI} />
    </>
  );
}
/** One extra on a display head. The full set is drawn on the character. */
function Extra({ n }: { n: number }) {
  const gold = <meshLambertMaterial color="#FFC93C" emissive="#5A3C00" />;
  return (
    <group position={[0, 1.83, 0]}>
      {n === 1 && [-0.1, 0.1].map((x) => <mesh key={x} position={[x, 0, 0.26]}><torusGeometry args={[0.075, 0.016, 8, 20]} />{gold}</mesh>)}
      {n === 2 && <><mesh><torusGeometry args={[0.31, 0.03, 8, 24, Math.PI]} /><meshLambertMaterial color="#0F1E45" /></mesh>{[-0.3, 0.3].map((x) => <mesh key={x} position={[x, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.12, 0.12, 0.1, 16]} /><meshLambertMaterial color="#FF6B4A" /></mesh>)}</>}
      {n === 6 && [-0.105, 0.105].map((x) => <Box key={x} at={[x, 0, 0.25]} size={[0.17, 0.12, 0.05]} color="#10131F" />)}
      {n === 4 && <mesh position={[0, 0.5, 0]} rotation={[Math.PI / 2 - 0.15, 0, 0]}><torusGeometry args={[0.24, 0.035, 10, 32]} /><meshBasicMaterial color="#FFE68A" toneMapped={false} /></mesh>}
      {n === 7 && <mesh position={[0, -0.24, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.18, 0.075, 10, 24]} /><meshLambertMaterial color="#E2432F" /></mesh>}
    </group>
  );
}

/* ---------- The theater ---------- */

const time = (at: number) => new Date(at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
/** The board in the lobby. Drawn again every few seconds. */
function Board({ shows }: { shows: Record<TheaterId, Show[]> }) {
  const map = useMade(() => {
    const c = document.createElement("canvas");
    [c.width, c.height] = [1280, 640];
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }, []);
  useEffect(() => {
    const draw = () => {
      // eslint-disable-next-line react-hooks/immutability -- textures are redrawn in place
      const g = (map.image as HTMLCanvasElement).getContext("2d")!;
      const family = getComputedStyle(document.body).getPropertyValue("--font-archivo") || "sans-serif";
      const say = (s: string, x: number, y: number, px: number, color: string, max: number) => {
        g.font = `800 ${px}px ${family}`;
        g.fillStyle = color;
        g.fillText(s, x, y, max);
      };
      g.fillStyle = "#0A1533";
      g.fillRect(0, 0, 1280, 640);
      g.textBaseline = "middle";
      const now = Date.now();
      THEATERS.forEach((id, i) => {
        const y = i * 160;
        g.fillStyle = HOUSES[id].color;
        g.fillRect(0, y + 8, 120, 144);
        say(`${i + 1}`, 38, y + 84, 90, "#0F1E45", 80);
        const on = onNow(shows[id], now);
        say(HOUSES[id].name, 150, y + 36, 30, HOUSES[id].color, 700);
        say(on ? on.show.title : "No show right now", 150, y + 80, 42, "#FFFFFF", 600);
        say(on ? "Now playing" : "Check back soon", 150, y + 126, 28, "#B9C6EA", 700);
        on?.next.slice(0, 2).forEach((n, k) => say(`${time(n.at)}  ${n.show.title}`, 790, y + 56 + k * 48, 26, "#FFE3A3", 470));
      });
       
      map.needsUpdate = true;
    };
    draw();
    const id = setInterval(draw, 4000);
    return () => clearInterval(id);
  }, [map, shows]);
  return (
    <group position={[0, 4.1, -9.8]}>
      <Box at={[0, 0, -0.08]} size={[8.5, 4.4, 0.16]} color="#FFC93C" />
      <mesh position={[0, 0, 0.02]}>
        <planeGeometry args={[8.1, 4.05]} />
        <meshBasicMaterial map={map} toneMapped={false} />
      </mesh>
      {Array.from({ length: 18 }, (_, i) => (
        <mesh key={i} position={[-4.1 + i * 0.482, 2.13, 0.06]}>
          <sphereGeometry args={[0.06, 8, 6]} />
          <meshBasicMaterial color={i % 2 ? "#FFFFFF" : "#FF6B4A"} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}
export function Lobby({ shows }: { shows: Record<TheaterId, Show[]> }) {
  return (
    <>
      <color attach="background" args={["#230B15"]} />
      <Lights sky="#FFE9DC" ground="#7A2F45" power={2.2} />
      <Room w={14.6} d={10} h={7.4} wall="#7A2036" side="#8E2A41" floor="#4A1526" trim="#FFC93C" />
      <Floor at={[0, 0.012, 1]} size={[4, 18]} color="#A8324D" />
      <Board shows={shows} />
      {THEATERS.map((t, i) => {
        const x = [-11, -6.4, 6.4, 11][i];
        return (
          <group key={t}>
            <Doorway at={[x, 0, -9.9]} color="#16060C" frame={HOUSES[t].color} />
            <Sign text={`THEATER ${i + 1}`} width={3.4} height={0.62} color="#FFFFFF" size={0.85} position={[x, 4.25, -9.85]} />
            <Sign text={HOUSES[t].name} width={3.4} height={0.42} color="#FFE3A3" size={0.8} position={[x, 3.78, -9.85]} />
          </group>
        );
      })}
      {/* Popcorn. */}
      <group position={[-10.5, 0, 4]}>
        <Box at={[0, 0.6, 0]} size={[5.2, 1.2, 1.6]} color="#FFC93C" />
        <Box at={[0, 1.24, 0]} size={[5.4, 0.1, 1.8]} color="#FFF6DC" />
        <Box at={[-1.4, 2, -0.1]} size={[1.3, 1.4, 1]} color="#BFE8FF" />
        <Box at={[-1.4, 2.78, -0.1]} size={[1.5, 0.18, 1.2]} color="#FF4B3A" />
        {Array.from({ length: 16 }, (_, i) => (
          <mesh key={i} position={[-1.85 + (i % 6) * 0.18, 1.42 + Math.floor(i / 6) * 0.15, 0.36]}>
            <icosahedronGeometry args={[0.11, 0]} />
            <meshLambertMaterial color="#FFF3C4" />
          </mesh>
        ))}
        {[0.4, 1.1, 1.8].map((x) => (
          <group key={x} position={[x, 1.56, 0]}>
            <mesh>
              <cylinderGeometry args={[0.2, 0.14, 0.5, 14]} />
              <meshLambertMaterial color="#FF4B3A" />
            </mesh>
            <mesh position={[0, 0.27, 0]}>
              <icosahedronGeometry args={[0.19, 1]} />
              <meshLambertMaterial color="#FFF3C4" />
            </mesh>
          </group>
        ))}
      </group>
      <mesh position={[10.5, 0.4, 4]}>
        <cylinderGeometry args={[1.6, 1.6, 0.8, 32]} />
        <meshLambertMaterial color="#A8324D" />
      </mesh>
      <Doorway at={[0, 0, 9.9]} turn={Math.PI} />
    </>
  );
}

/** The same spots every time, with no pattern you can see. */
const scatter = (i: number) => Math.abs(Math.sin(i * 127.1 + 311.7) * 43758.5453) % 1;
const SCREEN: V3 = [0, 4.35, -9.3];
const Still = ({ map }: { map: THREE.Texture | null }) => (
  <mesh position={SCREEN}>
    <planeGeometry args={[12.8, 7.2]} />
    {map ? <meshBasicMaterial map={map} toneMapped={false} /> : <meshBasicMaterial color="#0A1533" />}
  </mesh>
);
/** Plays whatever the schedule says, at the spot the schedule says. */
function VideoScreen({ list, sound }: { list: Show[]; sound: boolean }) {
  const [video] = useState(() => {
    const v = document.createElement("video");
    v.muted = true;
    v.loop = true;
    v.playsInline = true;
    v.crossOrigin = "anonymous";
    v.preload = "auto";
    return v;
  });
  const map = useMade(() => {
    const t = new THREE.VideoTexture(video);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [video]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/immutability -- media elements are changed in place
    video.muted = !sound;
  }, [video, sound]);
  useEffect(() => {
    let src = "";
    const tune = () => {
      const on = onNow(list, Date.now());
      if (!on?.show.src) return;
      if (on.show.src !== src) {
        src = on.show.src;
        // eslint-disable-next-line react-hooks/immutability -- media elements are changed in place
        video.src = src;
      }
      if (video.duration) {
        const at = on.into % video.duration;
        const off = Math.abs(video.currentTime - at);
        if (off > 0.8 && off < video.duration - 0.8) video.currentTime = at;
      }
      if (video.paused) void video.play().catch(() => {});
    };
    tune();
    const id = setInterval(tune, 1000);
    return () => {
      clearInterval(id);
      video.pause();
      video.removeAttribute("src");
      video.load();
    };
  }, [video, list]);
  return <Still map={map} />;
}
function CartoonScreen({ list }: { list: Show[] }) {
  const map = useMade(() => {
    const c = document.createElement("canvas");
    [c.width, c.height] = [960, 540];
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  const wait = useRef(0);
  useFrame((_, dt) => {
    wait.current -= dt;
    if (wait.current > 0) return;
    wait.current = 0.045;
    const on = onNow(list, Date.now());
    if (!on) return;
    drawShow((map.image as HTMLCanvasElement).getContext("2d")!, 960, 540, on.show, on.into);
    // eslint-disable-next-line react-hooks/immutability -- textures are redrawn in place
    map.needsUpdate = true;
  });
  return <Still map={map} />;
}
export function Auditorium({ id, list, sound }: { id: TheaterId; list: Show[]; sound: boolean }) {
  const c = HOUSES[id].color;
  const space = id === "t4";
  const spots = useMemo(() => {
    const p = new Float32Array(900);
    for (let i = 0; i < 300; i++) {
      const [a, b] = [scatter(i), scatter(i + 500)];
      p.set([Math.sin(a * Math.PI * 2) * 40, 4 + b * 40, Math.cos(a * Math.PI * 2) * 40], i * 3);
    }
    return p;
  }, []);
  return (
    <>
      <color attach="background" args={[space ? "#050816" : "#12070C"]} />
      <hemisphereLight args={["#DADCFF", "#5A3A4C", 1.5]} />
      <pointLight position={[0, 5, -6]} intensity={60} color="#DCE6FF" />
      {!space && <Room w={9} d={10} h={9} wall="#2A0E1A" side="#3A1424" floor="#1D0A12" trim={c} />}
      {space && (
        <>
          <Floor at={[0, 0, 0]} size={[18, 20]} color="#0C1030" />
          <points>
            <bufferGeometry>
              <bufferAttribute attach="attributes-position" args={[spots, 3]} />
            </bufferGeometry>
            <pointsMaterial color="#FFFFFF" size={0.24} />
          </points>
        </>
      )}
      <Box at={[0, SCREEN[1], SCREEN[2] - 0.12]} size={[13.3, 7.7, 0.16]} color="#05070F" />
      {!list.length ? (
        <>
          <Still map={null} />
          <Sign text="No shows right now" width={9} height={1.2} color="#FFFFFF" size={0.8} position={[0, 4.8, -9.2]} />
          <Sign text="Our educators' videos play here once we've watched them" width={11} height={0.7} color="#B9C6EA" size={0.7} position={[0, 3.7, -9.2]} />
        </>
      ) : list[0].scenes ? (
        <CartoonScreen list={list} />
      ) : (
        <VideoScreen list={list} sound={sound} />
      )}
      {[1, 2].map((row) => (
        <Box key={row} at={[0, row * 0.175, 0.6 + row * 2.6 + 0.5]} size={[18, row * 0.35, 2.6]} color="#24101A" />
      ))}
      {SEATS.map((s, i) => (
        <group key={i} position={[s.x, s.y, s.z]}>
          <Box at={[0, 0.42, 0.1]} size={[1.05, 0.3, 0.9]} color={c} />
          <Box at={[0, 0.95, 0.55]} size={[1.05, 1, 0.2]} color={c} />
          {[-0.6, 0.6].map((x) => (
            <Box key={x} at={[x, 0.6, 0.15]} size={[0.14, 0.24, 0.9]} color="#0A0508" />
          ))}
        </group>
      ))}
      <Doorway at={[0, 0, 9.8]} turn={Math.PI} color="#FFB98A" />
    </>
  );
}

/* ---------- The museum ---------- */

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
const Hung = ({ h, children }: { h: Hang; children: React.ReactNode }) => (
  <group position={[h.x, 2.7, h.z]} rotation={[0, h.turn, 0]}>
    {children}
  </group>
);
function MakerFrame({ e, h }: { e: Exhibit; h: Hang }) {
  return (
    <Hung h={h}>
      <Box at={[0, 0, -0.06]} size={[2.75, 3.4, 0.1]} color="#0F1E45" />
      <mesh>
        <planeGeometry args={[2.5, 3.15]} />
        <meshBasicMaterial color={e.color} toneMapped={false} />
      </mesh>
      {e.image ? (
        <Suspense fallback={null}>
          <Picture src={e.image} />
        </Suspense>
      ) : (
        <Sign text={e.year} width={2.3} height={1.3} size={0.8} position={[0, 0.35, 0.02]} />
      )}
      <Sign text={e.name} width={2.3} height={0.42} size={0.7} position={[0, -1.25, 0.02]} />
    </Hung>
  );
}
function ArtFrame({ i, h }: { i: number; h: Hang }) {
  const p = ART[i];
  const map = useMade(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    p.draw(c.getContext("2d")!, 512, p.knob.start);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [p]);
  return (
    <Hung h={h}>
      <Box at={[0, 0.15, -0.06]} size={[2.86, 2.86, 0.12]} color="#FFC93C" />
      <mesh position={[0, 0.15, 0.012]}>
        <planeGeometry args={[2.6, 2.6]} />
        <meshBasicMaterial map={map} toneMapped={false} />
      </mesh>
      <Sign text={p.title} width={2.6} height={0.34} background="#FFFFFF" size={0.66} position={[0, -1.56, 0.02]} />
    </Hung>
  );
}
function Sculpture({ at, color, turn, children }: { at: V3; color: string; turn: number; children: React.ReactNode }) {
  const g = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => void (g.current!.rotation.y += dt * turn));
  return (
    <group position={at}>
      <Box at={[0, 0.45, 0]} size={[1.9, 0.9, 1.9]} color="#FFFFFF" />
      <mesh ref={g} position={[0, 2.05, 0]}>
        {children}
        <meshStandardMaterial color={color} metalness={0.35} roughness={0.35} />
      </mesh>
    </group>
  );
}
export function MuseumRoom() {
  const inner = (x: number, z: number) => <Box key={`${x}${z}`} at={[x, 3, z]} size={[0.5, 6, 5.8]} color="#E4E9F5" />;
  return (
    <>
      <color attach="background" args={["#C9D3EA"]} />
      <Lights sky="#FFFFFF" ground="#C9B08C" power={2.5} />
      <Room w={21} d={9.2} h={6} wall="#F3F5FA" side="#E4E9F5" floor="#C9A77A" trim="#0F1E45" />
      {[-7, 7].flatMap((x) => [inner(x, -6.3), inner(x, 6.3)])}
      {[-7, 7].map((x) => (
        <Box key={x} at={[x, 5.2, 0]} size={[0.5, 1.6, 6.9]} color="#E4E9F5" />
      ))}
      <Sign text="THE MAKERS" width={4.4} height={0.8} size={0.85} position={[-6.7, 5.1, 0]} rotation={[0, Math.PI / 2, 0]} />
      <Sign text="ART FROM MATH" width={4.8} height={0.8} size={0.85} position={[6.7, 5.1, 0]} rotation={[0, -Math.PI / 2, 0]} />
      {EXHIBITS.map((e, i) => (
        <MakerFrame key={e.id} e={e} h={MAKER_WALL[i]} />
      ))}
      {ART.map((p, i) => (
        <ArtFrame key={p.id} i={i} h={ART_WALL[i]} />
      ))}
      <Sculpture at={[0, 0, -0.5]} color="#FF6B4A" turn={0.35}>
        <torusKnotGeometry args={[0.62, 0.2, 140, 18, 2, 3]} />
      </Sculpture>
      <Sculpture at={[-3.6, 0, -4.6]} color="#19C3A6" turn={-0.3}>
        <icosahedronGeometry args={[0.82, 0]} />
      </Sculpture>
      <Sculpture at={[3.6, 0, -4.6]} color="#F2A93B" turn={0.25}>
        <torusKnotGeometry args={[0.6, 0.15, 160, 14, 5, 3]} />
      </Sculpture>
      {[-14, 14].map((x) => (
        <Box key={x} at={[x, 0.45, 0]} size={[3.2, 0.3, 1.2]} color="#0F1E45" />
      ))}
      <Doorway at={[0, 0, 9.1]} turn={Math.PI} />
    </>
  );
}
