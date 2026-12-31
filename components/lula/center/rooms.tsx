"use client";

// Inside the Center: the game room and the theater. The mall and the museum have their own files.

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { game } from "@/lib/lula/catalog";
import { bucket } from "@/lib/lula/buckets";
import { drawShow, HOUSES, onNow, type Show } from "@/lib/lula/shows";
import { SEATS, THEATERS, type Cabinet, type TheaterId } from "@/lib/lula/world";
import { Sign } from "@/components/lula/sign";
import { Box, Doorway, Floor, Room, type V3 } from "./build";
import type { Yard } from "./district";
import { Built, Hall, shell, Shine } from "./hall";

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
const gameHall = (y: Yard) => shell(y, 14.7, 9.5, 7, "#3A2A78", "#FF8FC0");
const NO_PATHS: [number, number][] = [[-12, -6], [-6, -6], [0, -6], [6, -6], [12, -6], [-12, 0], [12, 0]];
export function CabinetRoom({ cabs, near }: { cabs: CabInfo[]; near: string | null }) {
  return (
    <Hall>
      <Built make={gameHall} />
      <Shine w={15.7} d={10.5} paths={NO_PATHS} stone="#33296E" light="#5CF2D6" roof={7} ring={2.6} />
      <Sign text="PICK A CABINET" width={10} height={1.2} color="#FFC93C" size={0.9} position={[0, 5.3, -10.3]} />
      <Sign text="MADE BY PLAYERS" width={7} height={0.9} color="#5CF2D6" size={0.85} position={[-15.5, 4.8, 0]} rotation={[0, Math.PI / 2, 0]} />
      <Sign text="MADE BY PLAYERS" width={7} height={0.9} color="#5CF2D6" size={0.85} position={[15.5, 4.8, 0]} rotation={[0, -Math.PI / 2, 0]} />
      {cabs.map((c) => (
        <Cab key={c.id} c={c} name={c.name} price={c.price} color={bucket(game(c.id)?.bucket ?? "mind").color} near={near === `cab:${c.id}`} />
      ))}
      <Doorway at={[0, 0, 10.3]} turn={Math.PI} color="#8FF5E2" />
    </Hall>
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
const lobby = (y: Yard) => {
  shell(y, 13.6, 9.1, 7, "#8A2A42", "#FFC93C", 6);
  // Gold fins on both sides, like the front of the building.
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) y.put("slab", [s * 14.35, 3.3, (i - 4) * 2], [0.4, 6 - Math.abs(i - 4) * 0.5, 0.5], i % 2 ? "#FFC93C" : "#6B1F33");
  y.put("slab", [0, 4.1, -9.98], [9.3, 5, 0.3], "#5A1527");
};
const DOORS: [number, number][] = [[-11, -7.4], [-6.4, -7.4], [0, -3.4], [6.4, -7.4], [11, -7.4], [0, 8.8]];
export function Lobby({ shows }: { shows: Record<TheaterId, Show[]> }) {
  return (
    <Hall>
      <Built make={lobby} />
      <Shine w={14.7} d={10.1} paths={DOORS} stone="#A34A5E" light="#FFC93C" roof={7} ring={2.4} />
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
    </Hall>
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
