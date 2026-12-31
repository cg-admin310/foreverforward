"use client";

// The arcade floor, and what its five games look like. The rules and physics
// are in lib/lula/midway.ts; this only draws where everything is.

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Bowling, GREEN, Hockey, HOOP, Hoops, LANE, MIDWAY, newGame, PinDown, RACK, Skeet, SKY, SWEET, TABLE, type Game, type Input, type MidwayGame } from "@/lib/lula/midway";
import { STATIONS } from "@/lib/lula/world";
import { Sign } from "@/components/lula/sign";
import { Box, Doorway, Floor, type V3 } from "./build";
import type { Yard } from "./district";
import { Built, Hall, shell, Shine } from "./hall";

export interface Live {
  id: MidwayGame["id"];
  game: Game;
  input: React.RefObject<Input>;
}
/** Where the camera goes for each game, from the player's feet. */
export const CAMS: Record<MidwayGame["id"], { at: V3; look: V3 }> = {
  hoops: { at: [1.5, 2.7, 3.6], look: [0, 2.5, -4] },
  pins: { at: [0.9, 2.6, 2.7], look: [0, 1.7, -5] },
  bowling: { at: [0.5, 3.3, 3.1], look: [0.1, 0.3, -6.5] },
  skeet: { at: [1, 3, 4], look: [0, 2.9, -9] },
  hockey: { at: [0, 4, 1.3], look: [0, 0.9, -2.7] },
};

type Bits = React.RefObject<(THREE.Object3D | null)[]>;
const keep = (r: Bits, i: number) => (o: THREE.Object3D | null) => void (r.current[i] = o);

function HoopsView({ g }: { g: Hoops }) {
  const ball = useRef<THREE.Mesh>(null);
  const net = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => {
    const b = g.ball;
    ball.current!.position.set(b?.x ?? 0.32, b?.y ?? 1.35, b?.z ?? -0.4);
    if (b) ball.current!.rotation.x -= dt * 7;
    net.current!.scale.y += ((b?.in && b.y > 2 ? 1.35 : 1) - net.current!.scale.y) * Math.min(1, dt * 14);
  });
  return (
    <group>
      <Floor at={[0, 0.02, -3]} size={[4.8, 7]} color="#C98A4B" />
      <Floor at={[0, 0.03, -3.6]} size={[2.2, 4.6]} color="#FF6B4A" />
      <Box at={[0, 1.6, HOOP.z - 1.1]} size={[0.2, 3.2, 0.2]} color="#0F1E45" />
      <Box at={[0, 3.6, HOOP.z - 0.62]} size={[1.9, 1.3, 0.08]} color="#FFFFFF" />
      <Box at={[0, 3.45, HOOP.z - 0.56]} size={[0.72, 0.52, 0.03]} color="#FF4B3A" glow />
      <Box at={[0, 3.45, HOOP.z - 0.54]} size={[0.6, 0.4, 0.03]} color="#FFFFFF" />
      <mesh position={[0, HOOP.y, HOOP.z]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[HOOP.r, 0.03, 10, 32]} />
        <meshBasicMaterial color="#FF5A2C" toneMapped={false} />
      </mesh>
      <group position={[0, HOOP.y, HOOP.z]}>
        <mesh ref={net} position={[0, -0.24, 0]}>
          <cylinderGeometry args={[HOOP.r, 0.21, 0.48, 14, 4, true]} />
          <meshBasicMaterial color="#FFFFFF" wireframe />
        </mesh>
      </group>
      <mesh ref={ball}>
        <sphereGeometry args={[0.16, 20, 16]} />
        <meshLambertMaterial color="#F07F2E" />
        <mesh rotation={[0.4, 0, 0]}>
          <torusGeometry args={[0.161, 0.006, 6, 28]} />
          <meshBasicMaterial color="#3A1C0E" />
        </mesh>
        <mesh rotation={[0.4, Math.PI / 2, 0]}>
          <torusGeometry args={[0.161, 0.006, 6, 28]} />
          <meshBasicMaterial color="#3A1C0E" />
        </mesh>
      </mesh>
    </group>
  );
}

const Reticle = ({ of, color }: { of: React.RefObject<THREE.Group | null>; color: string }) => (
  <group ref={of}>
    <mesh>
      <ringGeometry args={[0.24, 0.3, 32]} />
      <meshBasicMaterial color={color} depthTest={false} transparent toneMapped={false} />
    </mesh>
    <mesh>
      <circleGeometry args={[0.05, 16]} />
      <meshBasicMaterial color={color} depthTest={false} transparent toneMapped={false} />
    </mesh>
  </group>
);

function PinsView({ g, on }: { g: PinDown; on: boolean }) {
  const pins: Bits = useRef([]);
  const ball = useRef<THREE.Mesh>(null);
  const aim = useRef<THREE.Group>(null);
  useFrame(() => {
    g.pins.forEach((p, i) => {
      const o = pins.current[i];
      if (!o) return;
      const t = Math.max(0, p.down);
      o.visible = t < 1.1;
      o.position.set(p.x + p.vx * t, Math.max(p.y - 4.9 * t * t, p.down >= 0 ? -RACK.y + 0.2 : p.y) + 0.3, -t * 1.6);
      o.rotation.set(-t * 5, 0, -p.vx * t * 1.6);
    });
    aim.current!.visible = on && !g.ball && !g.over;
    aim.current!.position.set(g.aim.x, g.aim.y, RACK.z + 0.3);
    const b = g.ball;
    ball.current!.visible = !!b || !on;
    if (b) ball.current!.position.set(0.3 + (b.tx - 0.3) * b.t, 1.7 + (b.ty - 1.7) * b.t + Math.sin(b.t * Math.PI) * 0.35, -0.3 + (RACK.z + 0.3) * b.t);
    else ball.current!.position.set(0.32, 1.35, -0.4);
  });
  return (
    <group>
      <Floor at={[0, 0.02, -3]} size={[4.8, 7]} color="#6B4A9E" />
      <Box at={[0, 0.9, -1.1]} size={[4.4, 0.12, 0.5]} color="#FFF6DC" />
      <Box at={[0, 0.42, -1.1]} size={[4.4, 0.84, 0.4]} color="#FF6B4A" />
      <Box at={[0, RACK.y - 0.06, RACK.z]} size={[2.4, 0.12, 0.7]} color="#FFF6DC" />
      <Box at={[0, (RACK.y - 0.1) / 2, RACK.z]} size={[2, RACK.y - 0.1, 0.5]} color="#0F1E45" />
      {[-2, -1, 0, 1, 2].map((k) => (
        <Box key={k} at={[k, 2, RACK.z - 1]} size={[1, 4, 0.1]} color={k % 2 ? "#FFF6DC" : "#FFC93C"} />
      ))}
      <group position={[0, RACK.y, RACK.z]}>
        {g.pins.map((_, i) => (
          <group key={i} ref={keep(pins, i)}>
            <mesh>
              <cylinderGeometry args={[0.17, 0.2, 0.6, 18]} />
              <meshLambertMaterial color="#FFFFFF" />
            </mesh>
            <mesh>
              <cylinderGeometry args={[0.189, 0.195, 0.15, 18]} />
              <meshLambertMaterial color="#19A78E" />
            </mesh>
          </group>
        ))}
      </group>
      <mesh ref={ball}>
        <sphereGeometry args={[0.12, 16, 12]} />
        <meshLambertMaterial color="#FF4B3A" />
      </mesh>
      <Reticle of={aim} color="#0F1E45" />
    </group>
  );
}

function BowlView({ g, on }: { g: Bowling; on: boolean }) {
  const pins: Bits = useRef([]);
  const ball = useRef<THREE.Mesh>(null);
  const arrow = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    g.pins.forEach((p, i) => {
      const o = pins.current[i];
      if (!o) return;
      const k = Math.min(1, p.fell / 0.22);
      const l = Math.hypot(p.vx, p.vz) || 1;
      if (!p.down) o.rotation.set(0, 0, 0);
      else if (p.fell < 0.25) o.rotation.set((p.vz / l) * k * 1.5, 0, (-p.vx / l) * k * 1.5);
      o.position.set(p.x, p.down ? 0.08 * k : 0, p.z);
      o.visible = Math.abs(p.x) < 1.2 && p.z > LANE.end - 0.4;
    });
    const b = g.ball;
    ball.current!.position.set(b.x, b.gutter ? 0.08 : 0.19, Math.max(b.z, LANE.end - 0.6));
    ball.current!.visible = b.z > LANE.end - 0.5;
    ball.current!.rotation.x += b.vz * dt * 5;
    arrow.current!.visible = on && !g.over && (g.phase === "place" || g.phase === "turn");
    arrow.current!.position.set(g.x, 0.06, -0.7);
    arrow.current!.rotation.y = -g.turn;
  });
  return (
    <group>
      <Floor at={[0, 0.02, -5]} size={[1.6, 9.4]} color="#E0AE72" />
      {[-0.93, 0.93].map((x) => (
        <Floor key={x} at={[x, 0.015, -5]} size={[0.26, 9.4]} color="#39456E" />
      ))}
      {[-1.12, 1.12].map((x) => (
        <Box key={x} at={[x, 0.1, -5]} size={[0.12, 0.2, 9.4]} color="#5CF2D6" glow />
      ))}
      {[-0.45, -0.225, 0, 0.225, 0.45].map((x) => (
        <mesh key={x} position={[x, 0.03, -3.6 - (0.45 - Math.abs(x)) * 0.8]} rotation={[-Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.05, 0.22, 3]} />
          <meshBasicMaterial color="#7A3E18" />
        </mesh>
      ))}
      <Box at={[0, 1.9, LANE.end - 0.3]} size={[2.6, 1.5, 0.2]} color="#19A78E" />
      <Box at={[0, 0.6, LANE.end - 0.5]} size={[2.4, 1.2, 0.1]} color="#0A1533" />
      {g.pins.map((_, i) => (
        <group key={i} ref={keep(pins, i)}>
          <mesh position={[0, 0.17, 0]}>
            <cylinderGeometry args={[0.055, 0.075, 0.34, 12]} />
            <meshLambertMaterial color="#FFFFFF" />
          </mesh>
          <mesh position={[0, 0.17, 0]}>
            <sphereGeometry args={[0.092, 14, 10]} />
            <meshLambertMaterial color="#FFFFFF" />
          </mesh>
          <mesh position={[0, 0.34, 0]}>
            <cylinderGeometry args={[0.046, 0.046, 0.05, 12]} />
            <meshBasicMaterial color="#FF4B3A" />
          </mesh>
          <mesh position={[0, 0.42, 0]}>
            <sphereGeometry args={[0.062, 12, 10]} />
            <meshLambertMaterial color="#FFFFFF" />
          </mesh>
        </group>
      ))}
      <mesh ref={ball}>
        <sphereGeometry args={[0.17, 22, 16]} />
        <meshLambertMaterial color="#6F4BD8" />
        <mesh position={[0.05, 0.13, 0.09]}>
          <sphereGeometry args={[0.03, 8, 6]} />
          <meshBasicMaterial color="#130B2B" />
        </mesh>
      </mesh>
      <group ref={arrow}>
        <mesh position={[0, 0, -0.8]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.07, 1.3]} />
          <meshBasicMaterial color="#FF4B3A" toneMapped={false} />
        </mesh>
        <mesh position={[0, 0, -1.55]} rotation={[-Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.13, 0.28, 3]} />
          <meshBasicMaterial color="#FF4B3A" toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

function SkeetView({ g, on }: { g: Skeet; on: boolean }) {
  const discs: Bits = useRef([]);
  const aim = useRef<THREE.Group>(null);
  const beam = useRef<THREE.Mesh>(null);
  const v = useMemo(() => ({ a: new THREE.Vector3(1.1, 2.3, 0), b: new THREE.Vector3() }), []);
  useFrame(({ clock }) => {
    for (let i = 0; i < 2; i++) {
      const o = discs.current[i]!;
      const d = g.discs[i];
      o.visible = !!d;
      if (!d) continue;
      o.position.set(d.x, d.y, SKY.z);
      o.rotation.set(1.2, clock.elapsedTime * 9, 0);
      const lit = d.lit >= 0;
      o.scale.setScalar(lit ? 1 + d.lit * 5 : 1);
      const m = (o as THREE.Mesh).material as THREE.MeshBasicMaterial;
      m.color.set(lit ? "#FFF3B8" : "#FF7A3C");
      m.opacity = lit ? Math.max(0, 1 - d.lit * 2.4) : 1;
    }
    aim.current!.visible = on && !g.over;
    aim.current!.position.set(g.aim.x, g.aim.y, SKY.z + 0.4);
    aim.current!.scale.setScalar(1.9);
    const f = g.flash;
    const line = beam.current!;
    line.visible = f.t < 0.11;
    if (line.visible) {
      v.b.set(f.x, f.y, SKY.z);
      line.position.copy(v.a).add(v.b).multiplyScalar(0.5);
      line.scale.set(1, 1, v.a.distanceTo(v.b));
      line.lookAt(line.parent!.localToWorld(v.b.clone()));
    }
  });
  return (
    <group>
      <Floor at={[0, 0.02, -2]} size={[4.8, 5]} color="#24407F" />
      <Box at={[0, 0.5, -1]} size={[4.4, 1, 0.3]} color="#FFC93C" />
      <mesh position={[0, 3.6, -10.2]}>
        <planeGeometry args={[on ? 12.4 : 5, 7]} />
        <meshBasicMaterial color="#0C1B4D" toneMapped={false} />
      </mesh>
      {Array.from({ length: 26 }, (_, i) => (
        <mesh key={i} position={[(((i * 73) % 100) / 100 - 0.5) * (on ? 12 : 4.6), 0.6 + ((i * 41) % 60) / 10, -10.15]}>
          <circleGeometry args={[0.03 + (i % 3) * 0.015, 8]} />
          <meshBasicMaterial color="#FFFFFF" toneMapped={false} />
        </mesh>
      ))}
      {[0, 1].map((i) => (
        <mesh key={i} ref={keep(discs, i)}>
          <cylinderGeometry args={[0.36, 0.42, 0.1, 24]} />
          <meshBasicMaterial color="#FF7A3C" transparent toneMapped={false} />
        </mesh>
      ))}
      <mesh ref={beam} visible={false}>
        <boxGeometry args={[0.1, 0.1, 1]} />
        <meshBasicMaterial color="#8FF5E2" toneMapped={false} />
      </mesh>
      {/* The drone that does the flashing. */}
      <group position={[1.1, 2.3, 0]}>
        <mesh>
          <sphereGeometry args={[0.2, 18, 14]} />
          <meshLambertMaterial color="#F3F5FA" />
        </mesh>
        <mesh position={[0, 0, -0.17]}>
          <sphereGeometry args={[0.08, 12, 10]} />
          <meshBasicMaterial color="#5CF2D6" toneMapped={false} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.3, 0.03, 8, 24]} />
          <meshLambertMaterial color="#FFC93C" />
        </mesh>
      </group>
      <Reticle of={aim} color="#FFFFFF" />
    </group>
  );
}

function HockeyView({ g }: { g: Hockey }) {
  const you = useRef<THREE.Group>(null);
  const bot = useRef<THREE.Group>(null);
  const puck = useRef<THREE.Mesh>(null);
  const { half, near, far, y } = TABLE;
  const mid = (near + far) / 2;
  const long = near - far;
  useFrame(() => {
    you.current!.position.set(g.you.x, y + 0.03, g.you.z);
    bot.current!.position.set(g.bot.x, y + 0.03, g.bot.z);
    puck.current!.position.set(g.puck.x, y + 0.045, g.puck.z);
  });
  const paddle = (color: string) => (
    <>
      <mesh position={[0, 0.04, 0]}>
        <cylinderGeometry args={[TABLE.paddle, TABLE.paddle, 0.08, 28]} />
        <meshLambertMaterial color={color} />
      </mesh>
      <mesh position={[0, 0.12, 0]}>
        <cylinderGeometry args={[0.075, 0.09, 0.14, 16]} />
        <meshLambertMaterial color={color} />
      </mesh>
    </>
  );
  return (
    <group>
      <Floor at={[0, 0.02, -2.6]} size={[4.8, 6.4]} color="#3B2A6B" />
      <Box at={[0, y / 2 - 0.05, mid]} size={[half * 2, y - 0.1, long - 0.5]} color="#0F1E45" />
      <Box at={[0, y - 0.05, mid]} size={[half * 2 + 0.3, 0.1, long + 0.3]} color="#FF8FC0" />
      <Box at={[0, y - 0.01, mid]} size={[half * 2, 0.05, long]} color="#F3F8FF" glow />
      {[-1, 1].map((s) => (
        <group key={s}>
          <Box at={[s * (half + 0.08), y + 0.06, mid]} size={[0.14, 0.14, long + 0.3]} color="#FF6B9F" />
          <Box at={[s * (half + TABLE.goal) * 0.5, y + 0.06, near + 0.08]} size={[half - TABLE.goal, 0.14, 0.14]} color="#FF6B9F" />
          <Box at={[s * (half + TABLE.goal) * 0.5, y + 0.06, far - 0.08]} size={[half - TABLE.goal, 0.14, 0.14]} color="#FF6B9F" />
        </group>
      ))}
      <Box at={[0, y + 0.017, mid]} size={[half * 2, 0.004, 0.04]} color="#FF4B3A" glow />
      <mesh position={[0, y + 0.02, mid]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.36, 0.4, 40]} />
        <meshBasicMaterial color="#FF4B3A" toneMapped={false} />
      </mesh>
      <Box at={[0, y + 0.018, near]} size={[TABLE.goal * 2, 0.02, 0.1]} color="#0F1E45" />
      <Box at={[0, y + 0.018, far]} size={[TABLE.goal * 2, 0.02, 0.1]} color="#0F1E45" />
      <mesh ref={puck}>
        <cylinderGeometry args={[TABLE.puck, TABLE.puck, 0.05, 26]} />
        <meshLambertMaterial color="#19A78E" />
      </mesh>
      <group ref={you}>{paddle("#FFC93C")}</group>
      <group ref={bot}>{paddle("#FF4B3A")}</group>
      {/* The house bot, across the table. */}
      <group position={[0, 0, far - 0.9]}>
        <Box at={[0, 0.7, 0]} size={[0.8, 1.4, 0.5]} color="#6F9BFF" />
        <Box at={[0, 1.75, 0]} size={[0.9, 0.62, 0.56]} color="#C4CEE8" />
        <Box at={[0, 1.78, 0.29]} size={[0.7, 0.3, 0.04]} color="#0A1533" />
        {[-0.17, 0.17].map((x) => (
          <Box key={x} at={[x, 1.78, 0.32]} size={[0.13, 0.13, 0.02]} color="#5CF2D6" glow />
        ))}
      </group>
    </group>
  );
}

function View({ g, on }: { g: Game; on: boolean }) {
  if (g instanceof Hoops) return <HoopsView g={g} />;
  if (g instanceof PinDown) return <PinsView g={g} on={on} />;
  if (g instanceof Bowling) return <BowlView g={g} on={on} />;
  if (g instanceof Skeet) return <SkeetView g={g} on={on} />;
  return <HockeyView g={g as Hockey} />;
}

function Station({ info, live, near }: { info: MidwayGame; live: Live | null; near: boolean }) {
  const idle = useMemo(() => newGame(info.id), [info.id]);
  const on = live?.id === info.id;
  const { x, z } = STATIONS[info.id];
  // The discs fly wide, so the neighbors step aside for that one.
  if (live?.id === "skeet" && !on) return null;
  return (
    <group position={[x, 0, z]}>
      <View key={on ? "live" : "idle"} g={on ? live.game : idle} on={on} />
      {!on && (
        <>
          {[-2.6, 2.6].map((p) => (
            <Box key={p} at={[p, 2.5, -0.9]} size={[0.2, 5, 0.2]} color={info.color} />
          ))}
          <Box at={[0, 5.1, -0.9]} size={[5.6, 1.5, 0.3]} color={near ? "#FFFFFF" : info.color} glow={near} />
          <Sign text={info.name.toUpperCase()} width={5.2} height={0.8} size={0.7} position={[0, 5.32, -0.73]} />
          <Sign text={`${info.price} points`} width={3} height={0.46} size={0.76} position={[0, 4.72, -0.73]} />
        </>
      )}
    </group>
  );
}

/** Steps the game and tells the page when something changes. */
function Driver({ live, onTick }: { live: Live; onTick: () => void }) {
  const last = useRef("");
  useFrame((_, dt) => {
    live.game.step(Math.min(dt, 0.05), live.input.current);
    const now = `${live.game.score}|${live.game.status}|${live.game.beat}|${live.game.over}`;
    if (now !== last.current) {
      last.current = now;
      onTick();
    }
  }, -1);
  return null;
}

const hall = (y: Yard) => {
  shell(y, 20.7, 11.1, 9, "#26357A", "#5CF2D6");
  // Ribbons of light between the games.
  for (let i = 0; i < 6; i++) for (let k = 0; k < 3; k++) y.put("glow", [(i - 2.5) * 8 + (k - 1) * 0.5, 3.4, -11.9], [0.12, 5.4 - Math.abs(k - 1) * 1.6, 0.06], ["#FF6B4A", "#FFC93C", "#5CF2D6", "#FF8FC0", "#5AA9FF", "#8E7BFF"][i]);
};
const PATHS = [...MIDWAY.map((g): [number, number] => [STATIONS[g.id].x, STATIONS[g.id].z + 1.2]), [19.6, 5] as [number, number]];
export function ArcadeRoom({ live, near, onTick }: { live: Live | null; near: string | null; onTick: () => void }) {
  return (
    <Hall>
      <Built make={hall} />
      <Shine w={21.7} d={12.1} paths={PATHS} stone="#2A3778" light="#5CF2D6" roof={9} ring={3} />
      {Array.from({ length: 22 }, (_, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, i * 1.3]} position={[((i * 37) % 40) - 20, 0.012, 1.5 + ((i * 53) % 90) / 10]}>
          {i % 3 ? <ringGeometry args={[0.3, 0.42, i % 2 ? 3 : 24]} /> : <planeGeometry args={[0.9, 0.14]} />}
          <meshBasicMaterial color={["#FF6B4A", "#FFC93C", "#5CF2D6", "#FF8FC0"][i % 4]} toneMapped={false} />
        </mesh>
      ))}
      {MIDWAY.map((g) => (
        <Station key={g.id} info={g} live={live} near={near === `play:${g.id}`} />
      ))}
      <Doorway at={[0, 0, 11.9]} turn={Math.PI} />
      <Doorway at={[21.5, 0, 5]} turn={-Math.PI / 2} color="#FF8FC0" />
      <Sign text="GAME ROOM" width={5} height={0.9} color="#FFFFFF" size={0.85} position={[21.4, 4.3, 5]} rotation={[0, -Math.PI / 2, 0]} />
      <Sign text="PLAZA" width={3} height={0.8} color="#FFFFFF" size={0.85} position={[0, 4.3, 11.8]} rotation={[0, Math.PI, 0]} />
      {/* The snack counter. */}
      <group position={[-14, 0, 8]}>
        <Box at={[0, 0.55, 0]} size={[6, 1.1, 1.4]} color="#FF6B4A" />
        <Box at={[0, 1.14, 0]} size={[6.2, 0.1, 1.6]} color="#FFF6DC" />
        {[-2, -0.8, 0.4, 1.6].map((x, i) => (
          <mesh key={x} position={[x, 1.42, 0]}>
            <cylinderGeometry args={[0.2, 0.15, 0.46, 14]} />
            <meshLambertMaterial color={["#FFC93C", "#FFFFFF", "#5CF2D6", "#FF8FC0"][i]} />
          </mesh>
        ))}
      </group>
      {live && <Driver key={live.id} live={live} onTick={onTick} />}
    </Hall>
  );
}

/** The hoops shot bar. It moves every frame, so it's changed in place. */
export function Meter({ live }: { live: Live }) {
  const mark = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let id = 0;
    const draw = () => {
      if (mark.current) mark.current.style.left = `${(live.game as Hoops).bar * 100}%`;
      id = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(id);
  }, [live]);
  return (
    <span aria-hidden className="relative block h-9 w-72 max-w-full overflow-hidden rounded-xl bg-[var(--deep)]">
      <span className="absolute inset-y-0 bg-[#45F0A0]" style={{ left: `${(SWEET - GREEN) * 100}%`, width: `${GREEN * 200}%` }} />
      <span ref={mark} className="absolute inset-y-0 -ml-1 w-2 bg-white" />
    </span>
  );
}
