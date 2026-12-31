"use client";

// The race itself: the clock, the camera, the keys and what's on the screen. Skyline
// Run and both races around Eastbank use it. The rules are in lib/lula/skyline.ts.

import { useSharp } from "@/components/lula/use-sharp";
import { useEffect, useMemo, useRef, useState } from "react";
import { PerformanceMonitor } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { ArrowDown, ChevronsUp, RotateCw, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { playerName } from "@/lib/lula/catalog";
import { useLula } from "@/lib/lula/progress";
import { clock, floorAt, newRunner, place, scoreFor, step, type Beat, type Course, type Keys, type Part, type Runner } from "@/lib/lula/skyline";
import { sfx } from "@/lib/lula/sound";
import type { GameProps, Race } from "../types";
import { keepGhost, readGhost, type Ghost } from "./ghost";
import { Body, Goods, modeAt, modeOf, poseOf, Rival, Runaway, type Motion } from "./racers";

const SOUND: Partial<Record<Beat, () => void>> = { jump: sfx.off, lift: sfx.hop, vault: sfx.snap, slide: sfx.off, bump: sfx.wrong, fall: sfx.down, chip: sfx.tick, ring: sfx.right, pad: sfx.hop, takeoff: sfx.hop, land: sfx.snap, caught: sfx.beep, wall: sfx.off, kick: sfx.hop, roll: sfx.off, dodge: sfx.right };
/** Seconds of 3, 2, 1. */
const COUNT = 3;
const newKeys = (): Keys => ({ x: 0, y: 0, jump: false, slide: false, boost: false });

interface Hud {
  s: number;
  t: number;
  power: number;
  part: Part;
  /** Counting down, above 0. */
  count: number;
  note: string;
  gap: number | null;
  rivals: { id: string; s: number; t: number }[];
}
const place1 = (n: number) => ["1st", "2nd", "3rd"][n - 1] ?? `${n}th`;

function Engine({ course, me, keys, race, calm, go, keep, onHud, onDone }: { course: Course; me: React.RefObject<Runner>; keys: React.RefObject<Keys>; race?: Race; calm: boolean; go: boolean; /** Where to keep your best run, so you can race it. */ keep?: string; onHud: (h: Hud) => void; onDone: (p: Runner) => void }) {
  const st = useRef({ count: COUNT, sent: 0, shown: 9, over: 0, note: "", noteFor: 0, cu: 0, ch: 0, fov: 0, shake: 9, fly: 0, duck: 0, said: false, held: 0, walls: 0, y: floorAt(course, 0), tape: [] as Ghost["tape"], next: 0 });
  const tmp = useMemo(() => ({ eye: { x: 0, z: 0, yaw: 0 }, aim: { x: 0, z: 0, yaw: 0 }, look: new THREE.Vector3() }), []);
  const bars = useMemo(() => course.things.filter((t) => t.kind === "bar").map((t) => t.s), [course]);
  useFrame(({ camera, size }, raw) => {
    const dt = Math.min(raw, 0.05);
    const s = st.current;
    const p = me.current;
    if (race && s.count > 0 && s.held < 4) {
      // A friend whose computer took longer to open this gets waited for.
      const wait = Math.max(0, ...race.rivals().map((r) => -(r.pose?.t ?? 0)));
      if (wait > s.count + 0.35) {
        s.held += wait - s.count;
        s.count = wait;
      }
    }
    if (go && s.count > 0) {
      const was = Math.ceil(s.count);
      s.count -= Math.min(raw, 0.25);
      if (Math.ceil(s.count) !== was) (s.count > 0 ? sfx.tick : sfx.right)();
    }
    if (go && s.count <= 0) {
      // Choppy computers take two small steps, so nobody jumps through a wall.
      const n = dt > 0.025 ? 2 : 1;
      for (let i = 0; i < n; i++)
        for (const b of step(course, p, keys.current, dt / n)) {
          SOUND[b]?.();
          if (b === "bump") s.shake = 0;
          const say = b === "caught" ? "Caught it!" : b === "takeoff" ? "Armor on!" : b === "land" ? "Run!" : b === "dodge" ? "Dodged!" : b === "wall" && !s.walls++ ? "Wall run!" : "";
          if (say) [s.note, s.noteFor] = [say, 1.6];
        }
      if (keep && !p.done && p.t >= s.next) {
        s.next += 0.1;
        s.tape.push([+p.s.toFixed(1), +p.u.toFixed(1), +p.h.toFixed(1), poseOf(p).m]);
      }
    }
    s.noteFor -= dt;
    s.shake += dt;
    if (race && (s.sent += dt) > 0.12) {
      s.sent = 0;
      race.report(Math.min(p.s, course.end + 60), poseOf(p, s.count));
    }

    /* The camera: behind you and above, looking down the course */
    const fly = p.part === "fly";
    const D = THREE.MathUtils.damp;
    const tall = size.width < size.height;
    s.fly = D(s.fly, fly ? 1 : 0, 2.6, dt);
    s.duck = D(s.duck, modeOf(p) === "slide" || bars.some((b) => Math.abs(p.s - 9.5 - b) < 3.5) ? 1 : 0, 10, dt);
    s.cu = D(s.cu, p.u * (fly ? 0.84 : 0.74), fly ? 7 : 11, dt);
    s.ch = D(s.ch, p.h * (fly ? 0.9 : 0.6), fly ? 7 : 9, dt);
    const back = THREE.MathUtils.lerp(6.6, 7.4, s.fly) * (tall ? 1.12 : 1);
    const high = THREE.MathUtils.lerp(3.9 - s.duck * 2.65, 3.5, s.fly);
    const { eye, aim, look } = tmp;
    place(course, p.s - back, s.cu, eye);
    // City corners are tight, so look closer in and you stay in the picture.
    const ahead = course.narrow ? (fly ? 9 : 5.5) : 13;
    place(course, p.s + ahead, s.cu * 0.96, aim);
    const jolt = calm || s.shake > 0.3 ? 0 : 0.07 * Math.sin(s.shake * 60) * (1 - s.shake / 0.3);
    s.y = D(s.y, floorAt(course, p.s - back * 0.4), 9, dt);
    camera.position.set(eye.x, s.y + s.ch + high + jolt, eye.z);
    look.set(aim.x, floorAt(course, p.s + ahead) + s.ch + THREE.MathUtils.lerp((course.narrow ? 1.3 : 0.4) + s.duck * 0.9, course.narrow ? 0.5 : -0.2, s.fly), aim.z);
    camera.lookAt(look);
    const fast = calm ? 0 : (p.boosting ? 8 : 0) + (p.surge < 0.9 ? 5 : 0);
    s.fov = D(s.fov, fast, 4.5, dt);
    const cam = camera as THREE.PerspectiveCamera;
    const fov = (tall ? 70 : 57) + s.fov;
    if (Math.abs(cam.fov - fov) > 0.02) (Object.assign(cam, { fov }), cam.updateProjectionMatrix());

    s.shown += dt;
    if (s.shown > 0.09) {
      s.shown = 0;
      onHud({
        s: p.s,
        t: p.t,
        power: p.power,
        part: p.part,
        count: s.count,
        note: s.noteFor > 0 ? s.note : "",
        gap: p.prey === null || p.caught ? null : p.prey - p.s,
        rivals: race ? race.rivals().map((r) => ({ id: r.id, s: r.dist, t: Math.max(0, r.pose?.t ?? 0) })) : [],
      });
    }
    if (p.done && (s.over += dt) > 1.7 && !s.said) {
      s.said = true;
      if (keep) keepGhost(keep, { t: p.t, tape: s.tape });
      onDone(p);
    }
  });
  return null;
}

/** Light rushing past when you're quick. */
function Streaks({ course, me }: { course: Course; me: React.RefObject<Runner> }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const tmp = useMemo(() => ({ o: new THREE.Object3D(), at: { x: 0, z: 0, yaw: 0 } }), []);
  useFrame(({ clock: c }) => {
    const p = me.current;
    const on = p.boosting || p.surge < 0.8;
    const { o, at } = tmp;
    mesh.current!.visible = on;
    if (!on) return;
    for (let i = 0; i < 22; i++) {
      const a = i * 2.4;
      const out = 4 + ((i * 7) % 5) * 0.8;
      place(course, p.s + 26 - ((c.elapsedTime * 60 + i * 5.3) % 34), p.u + Math.cos(a) * out, at);
      o.position.set(at.x, floorAt(course, p.s) + Math.max(0.5, p.h + 1.6 + Math.sin(a) * out * 0.7), at.z);
      o.rotation.set(0, at.yaw, 0);
      o.scale.set(0.035, 0.035, 3.4);
      o.updateMatrix();
      mesh.current!.setMatrixAt(i, o.matrix);
    }
    mesh.current!.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, 22]} frustumCulled={false} visible={false}>
      <boxGeometry />
      <meshBasicMaterial color="#EFFFFC" transparent opacity={0.5} depthWrite={false} toneMapped={false} />
    </instancedMesh>
  );
}

const KEYS: Record<string, [axis: "x" | "y", by: number]> = { a: ["x", -1], arrowleft: ["x", -1], d: ["x", 1], arrowright: ["x", 1], w: ["y", 1], arrowup: ["y", 1], s: ["y", -1], arrowdown: ["y", -1] };

/** Your best run so far, right beside you. */
function BestRun({ course, me, ghost, look, solo }: { course: Course; me: React.RefObject<Runner>; ghost: Ghost } & Pick<React.ComponentProps<typeof Body>, "look" | "solo">) {
  const read = (): Motion | null => {
    const f = me.current.t * 10;
    const i = Math.floor(f);
    const [a, b] = [ghost.tape[i], ghost.tape[i + 1]];
    if (!a || !b) return null;
    const k = f - i;
    const mix = (n: 0 | 1 | 2) => a[n] + (b[n] - a[n]) * k;
    return { s: mix(0), u: mix(1), h: mix(2), vu: (b[1] - a[1]) * 10, vh: 0, mode: modeAt(a[3]) };
  };
  return <Body course={course} look={look} solo={solo} name="Your best" read={read} />;
}

/** `keep`: a race on a track that never changes, so you can chase your own best. */
export function Track({ course, race, go, save, onDone, keep, children, label, shadows }: { course: Course; race?: Race; go: boolean; save: ReturnType<typeof useLula>; onDone: GameProps["onDone"]; keep?: string; /** The place you race through. */ children: (me: React.RefObject<Runner>) => React.ReactNode; label: string; shadows?: boolean }) {
  const [start] = useState(() => {
    const [mine, of] = race?.lane?.() ?? [0, 1];
    return { ...newRunner(course, !race && !keep), u: (mine - (of - 1) / 2) * Math.min(2.6, 8.6 / of) };
  });
  const me = useRef<Runner>(start);
  const keys = useRef<Keys>(newKeys());
  const [hud, setHud] = useState<Hud>({ s: 0, t: 0, power: 0.35, part: course.first, count: COUNT, note: "", gap: null, rivals: [] });
  const { sharp, soften, sharpen } = useSharp(1.6);
  const [ghost] = useState(() => (keep && !race ? readGhost(keep) : null));
  const [calm] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [touch] = useState(() => matchMedia("(pointer: coarse)").matches);
  const [people, setPeople] = useState(() => race?.rivals() ?? []);
  useEffect(() => {
    if (!race) return;
    // Somebody can join a second late, or change places in the list.
    const look = () => setPeople((was) => (((now) => (now.length === was.length && now.every((r, i) => r.id === was[i].id) ? was : now))(race.rivals())));
    const id = setInterval(look, 700);
    return () => clearInterval(id);
  }, [race]);

  useEffect(() => {
    if (!go) return;
    const held = new Set<string>();
    const apply = () => {
      const k = keys.current;
      [k.x, k.y] = [0, 0];
      for (const h of held) if (KEYS[h]) k[KEYS[h][0]] += KEYS[h][1];
      // In the air, up is up, and only Space rolls.
      k.jump = held.has(" ") || (me.current.part === "run" && (held.has("w") || held.has("arrowup")));
      k.slide = held.has("s") || held.has("arrowdown");
      k.boost = held.has("shift");
    };
    const on = (down: boolean) => (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (!KEYS[k] && k !== " " && k !== "shift") return;
      e.preventDefault();
      if (down) held.add(k);
      else held.delete(k);
      apply();
    };
    const [kd, ku] = [on(true), on(false)];
    const clear = () => (held.clear(), apply());
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);
    window.addEventListener("blur", clear);
    return () => {
      window.removeEventListener("keydown", kd);
      window.removeEventListener("keyup", ku);
      window.removeEventListener("blur", clear);
    };
  }, [go]);

  /** Put a thumb down anywhere and drag: that's the stick. */
  const steer = (e: React.PointerEvent<HTMLElement>) => {
    const [x, y, id, el] = [e.clientX, e.clientY, e.pointerId, e.currentTarget];
    el.setPointerCapture(id);
    const lim = (v: number) => Math.max(-1, Math.min(1, v / 52));
    const move = (m: PointerEvent) => void (m.pointerId === id && Object.assign(keys.current, { x: lim(m.clientX - x), y: lim(y - m.clientY) }));
    const up = (m: PointerEvent) => {
      if (m.pointerId !== id) return;
      Object.assign(keys.current, { x: 0, y: 0 });
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
  };
  const hold = (k: "jump" | "slide" | "boost") => ({
    onPointerDown: (e: React.PointerEvent) => (e.stopPropagation(), void (keys.current[k] = true)),
    onPointerUp: () => void (keys.current[k] = false),
    onPointerLeave: () => void (keys.current[k] = false),
    onPointerCancel: () => void (keys.current[k] = false),
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });
  const read = (): Motion => {
    const p = me.current;
    return { s: p.s, u: p.u, h: p.h, vu: p.vu, vh: p.part === "fly" ? p.vh : 0, mode: modeOf(p) };
  };
  const finish = (p: Runner) => {
    const rings = course.things.some((t) => t.kind === "ring");
    const got = `${rings ? `${p.rings} ring${p.rings === 1 ? "" : "s"} and ` : ""}${p.chips} chips.`;
    onDone({ score: scoreFor(p.t), points: 0, big: clock(p.t), note: race || keep ? `${got}${p.dodges ? ` You rolled past ${p.dodges} drone${p.dodges === 1 ? "" : "s"}.` : ""}` : p.caught ? `You caught the runaway! ${got}` : `The runaway got away this time. ${got}` });
  };

  // Whoever has finished is ahead of whoever hasn't.
  const ahead = hud.rivals.filter((r) => (r.t ? hud.s < course.end || r.t < hud.t : r.s > hud.s && hud.s < course.end)).length;
  const run = hud.part === "run";
  const at = (s: number) => `${Math.max(0, Math.min(100, (s / course.end) * 100))}%`;
  const btn = "pointer-events-auto flex h-[4.5rem] w-[4.5rem] touch-none flex-col items-center justify-center rounded-2xl text-sm font-extrabold active:scale-95";
  const pill = "rounded-xl bg-[#0A1533]/80 px-3.5 py-1.5 font-extrabold tabular-nums";
  return (
    <>
      <div className="absolute inset-0" onPointerDown={go ? steer : undefined} role="img" aria-label={`${label}. A city at sunset, seen from behind your player.`}>
        <Canvas flat shadows={shadows} dpr={sharp} camera={{ fov: 57, near: 0.2, far: 900, position: [0, 4, -8] }}>
      <PerformanceMonitor bounds={() => [32, 52]} flipflops={3} onDecline={soften} onFallback={soften} onIncline={sharpen} />
          {children(me)}
          <Goods course={course} me={me} />
          <Streaks course={course} me={me} />
          <Engine course={course} me={me} keys={keys} race={race} calm={calm} go={go} keep={race ? undefined : keep} onHud={setHud} onDone={finish} />
          <Body course={course} look={save.look} solo={save.drone} read={read} paused={!go || hud.count > 0} />
          {race ? people.map((f) => f.look && f.drone && <Rival key={f.id} course={course} race={race} id={f.id} name={f.name} look={f.look} solo={f.drone} />) : keep ? ghost && <BestRun course={course} me={me} ghost={ghost} look={save.look} solo={save.drone} /> : <Runaway course={course} me={me} />}
        </Canvas>
      </div>
      {go && (
        <div className="pointer-events-none absolute inset-0 flex flex-col p-3 sm:p-4">
          <div className="flex items-start justify-between gap-3">
            <p className={cn(pill, "text-2xl")}>{clock(hud.t)}</p>
            <div className="mt-2.5 min-w-0 flex-1 sm:mx-6">
              {/* How far along everybody is. The line shows where the course changes. */}
              <div className="relative mx-auto h-2.5 max-w-xl rounded-full bg-[#0A1533]/70">
                <div className="absolute inset-y-0 left-0 rounded-full bg-[#5CF2E0]" style={{ width: at(hud.s) }} />
                {course.turn < course.end && <span className="absolute -inset-y-1 w-0.5 bg-white" style={{ left: at(course.turn) }} />}
                {hud.gap !== null && <span className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded bg-[#FF9A2E] ring-2 ring-white" style={{ left: at(hud.s + hud.gap) }} />}
                {hud.rivals.map((r) => (
                  <span key={r.id} className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#FF8FC0] ring-2 ring-white" style={{ left: at(r.s) }} />
                ))}
                <span className="absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--gold)] ring-2 ring-white" style={{ left: at(hud.s) }} />
              </div>
            </div>
            <p className={cn(pill, "text-2xl", ahead === 0 && race && "bg-[var(--gold)] text-[var(--ink)]")}>{race ? place1(ahead + 1) : keep ? (ghost ? `Best ${clock(ghost.t)}` : "First run") : hud.gap === null ? "Got it" : `${Math.max(0, Math.round(hud.gap))} m`}</p>
          </div>
          <div className="flex flex-1 items-center justify-center pb-24 text-center" aria-live="polite">
            {hud.count > 0 ? <p className="lula-shout text-8xl drop-shadow-[0_4px_0_#0A1533]">{Math.ceil(hud.count)}</p> : hud.t < 0.8 ? <p className="lula-shout text-8xl text-[var(--gold)] drop-shadow-[0_4px_0_#0A1533]">Go!</p> : hud.note ? <p className="lula-shout text-5xl drop-shadow-[0_4px_0_#0A1533] sm:text-7xl">{hud.note}</p> : null}
          </div>
          <div className="flex items-end justify-between gap-3">
            <div className="w-36 sm:w-56">
              {touch && hud.t < 6 && <p className={cn(pill, "mb-3 text-sm")}>{run ? "Drag to steer" : "Drag to fly"}</p>}
              <p className="mb-1 text-sm font-extrabold drop-shadow-[0_1px_2px_#0A1533]">Boost</p>
              <div className="h-3.5 overflow-hidden rounded-full bg-[#0A1533]/70">
                <div className="h-full rounded-full bg-[var(--gold)]" style={{ width: `${hud.power * 100}%` }} />
              </div>
            </div>
            {touch ? (
              <div className="flex gap-2">
                {run && (
                  <button type="button" className={cn(btn, "bg-[#0A1533]/80")} {...hold("slide")}>
                    <ArrowDown className="h-7 w-7" aria-hidden /> Slide
                  </button>
                )}
                <button type="button" className={cn(btn, "bg-[#0A1533]/80 text-[var(--gold)]")} {...hold("boost")}>
                  <Zap className="h-7 w-7" aria-hidden /> Boost
                </button>
                <button type="button" className={cn(btn, "bg-[var(--gold)] text-[var(--ink)]")} {...hold("jump")}>
                  {run ? <ChevronsUp className="h-7 w-7" aria-hidden /> : <RotateCw className="h-7 w-7" aria-hidden />} {run ? "Vault" : "Roll"}
                </button>
              </div>
            ) : (
              <p className={cn(pill, "text-sm sm:text-base")}>{run ? "Arrows steer. Space vaults. Down slides. Shift boosts." : "Arrows fly you up, down, left and right. Space rolls. Shift boosts."}</p>
            )}
          </div>
          <p className="sr-only">You are {playerName(save.name)}.</p>
        </div>
      )}
    </>
  );
}
