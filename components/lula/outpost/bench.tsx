"use client";

// The repair bench. One engine runs every job: it reads the steps in
// jobs.ts and moves the parts. Everything you can tap in 3D is also a button.

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { Lightbulb, X, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import type { DroneLook } from "@/lib/lula/drone";
import { droneName } from "@/lib/lula/drone";
import { rng, shuffle } from "@/lib/lula/math";
import type { Bench as BenchData, Job, Option, Prop, Step } from "@/lib/lula/outpost/jobs";
import { BOT_NAMES } from "@/lib/lula/outpost/bots";
import { sfx } from "@/lib/lula/sound";
import { Sign } from "@/components/lula/sign";
import { SoloUnit } from "@/components/lula/solo-unit";
import { RogueBody } from "./rogue";

type V3 = [number, number, number];
interface Shown {
  move: V3;
  turn: V3;
  color: string;
  glow: boolean;
  show: boolean;
  spin: number;
}
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

/** Where a part really is, counting whatever it's attached to. */
function whole(props: Prop[], id: string): V3 {
  const p = props.find((x) => x.id === id)!;
  return p.parent ? add(whole(props, p.parent), p.at) : p.at;
}
/** How the bench looks once the first `step` steps are done. */
function lookAt(b: BenchData, step: number): Map<string, Shown> {
  const out = new Map<string, Shown>(b.props.map((p) => [p.id, { move: [0, 0, 0], turn: [0, 0, 0], color: p.color, glow: !!p.glow, show: !p.hidden, spin: 0 }]));
  b.steps.forEach((s, i) => {
    if (s.do === "dial" && s.axis !== undefined) {
      const v = i < step ? (s.goal[0] + s.goal[1]) / 2 : s.from;
      out.get(s.on)!.turn[s.axis] = v * (s.per ?? 0);
    }
    if (i >= step) return;
    if (s.do === "cable")
      for (const l of s.links) {
        const plug = b.props.find((p) => p.id === l.from)!;
        const port = b.props.find((p) => p.id === l.to)!;
        const [a, z] = [whole(b.props, l.from), whole(b.props, l.to)];
        const off: V3 = l.to.startsWith("port-") ? [0.35, 0, 0] : [0, 0, (port.size[2] ?? port.size[0] * 2) / 2 + (plug.shape === "box" ? plug.size[2] / 2 : 0.1)];
        out.get(l.from)!.move = [z[0] - a[0] + off[0], z[1] - a[1] + off[1], z[2] - a[2] + off[2]];
      }
    for (const f of s.fx ?? []) {
      const o = out.get(f.id);
      if (!o) continue;
      if (f.move) o.move = [...f.move];
      if (f.turn) o.turn = [...f.turn];
      if (f.color) o.color = f.color;
      if (f.glow !== undefined) o.glow = f.glow;
      if (f.show !== undefined) o.show = f.show;
      if (f.spin) o.spin = f.spin;
    }
  });
  return out;
}

const Shape = ({ p }: { p: Prop }) => {
  const s = p.size;
  switch (p.shape) {
    case "box":
      return <boxGeometry args={[s[0], s[1], s[2]]} />;
    case "cyl":
      return <cylinderGeometry args={[s[0], s[0], s[1], 28]} />;
    case "cone":
      return <coneGeometry args={[s[0], s[1], 18]} />;
    case "torus":
      return <torusGeometry args={[s[0], s[1], 12, 32]} />;
    case "bowl":
      return <sphereGeometry args={[s[0], 36, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />;
    default:
      return <sphereGeometry args={[s[0], 20, 14]} />;
  }
};

interface PartProps {
  all: Prop[];
  p: Prop;
  looks: Map<string, Shown>;
  live: { on: string; axis: 0 | 1 | 2; turn: number } | null;
  hint: string[];
  onTap: (id: string) => void;
  onPress: (id: string, down: boolean) => void;
  onName: (n: string | null) => void;
}
function Part(q: PartProps) {
  const { p } = q;
  const l = q.looks.get(p.id)!;
  const g = useRef<THREE.Group>(null);
  const mat = useRef<THREE.MeshLambertMaterial>(null);
  const spin = useRef(0);
  const base = p.rot ?? [0, 0, 0];
  useFrame(({ clock }, dt) => {
    const o = g.current!;
    const k = Math.min(1, dt * 9);
    o.position.x += (p.at[0] + l.move[0] - o.position.x) * k;
    o.position.y += (p.at[1] + l.move[1] - o.position.y) * k;
    o.position.z += (p.at[2] + l.move[2] - o.position.z) * k;
    const t: V3 = [base[0] + l.turn[0], base[1] + l.turn[1], base[2] + l.turn[2]];
    if (q.live?.on === p.id) t[q.live.axis] = base[q.live.axis] + q.live.turn;
    spin.current += l.spin * dt;
    o.rotation.x += (t[0] - o.rotation.x) * k;
    o.rotation.y = l.spin ? spin.current : o.rotation.y + (t[1] - o.rotation.y) * k;
    o.rotation.z += (t[2] - o.rotation.z) * k;
    // Parts going away travel first, then vanish.
    const near = Math.abs(p.at[0] + l.move[0] - o.position.x) + Math.abs(p.at[1] + l.move[1] - o.position.y) + Math.abs(p.at[2] + l.move[2] - o.position.z) < 0.2;
    if (l.show) o.visible = true;
    else if (near) o.visible = false;
    if (mat.current) mat.current.emissiveIntensity = q.hint.includes(p.id) ? 0.45 + Math.sin(clock.elapsedTime * 6) * 0.35 : 0;
  });
  const kids = q.all.filter((c) => c.parent === p.id);
  const tap = !!p.name && l.show;
  return (
    <group ref={g} position={p.at} rotation={base} visible={!p.hidden}>
      <mesh
        scale={p.shape === "bowl" ? [1, p.size[1] / p.size[0], 1] : 1}
        onClick={tap ? (e) => (e.stopPropagation(), e.delta < 8 && q.onTap(p.id)) : undefined}
        onPointerDown={tap ? (e) => (e.stopPropagation(), q.onPress(p.id, true)) : undefined}
        onPointerUp={tap ? () => q.onPress(p.id, false) : undefined}
        onPointerOver={tap ? (e) => (e.stopPropagation(), q.onName(p.name!), (document.body.style.cursor = "pointer")) : undefined}
        onPointerOut={tap ? () => (q.onName(null), (document.body.style.cursor = "")) : undefined}
      >
        <Shape p={p} />
        {l.glow ? <meshBasicMaterial color={l.color} toneMapped={false} /> : <meshLambertMaterial ref={mat} color={l.color} emissive="#FFC93C" emissiveIntensity={0} side={p.shape === "bowl" ? THREE.DoubleSide : THREE.FrontSide} />}
      </mesh>
      {p.text && <Sign text={p.text} width={p.size[0] * 0.9} height={Math.min(0.5, p.size[1] * 0.5)} color={p.ink ?? "#FFFFFF"} size={0.7} position={[0, p.id === "tag" ? 0 : p.size[1] * 0.22, p.size[2] / 2 + 0.012]} />}
      {kids.map((c) => (
        <Part key={c.id} {...q} p={c} />
      ))}
    </group>
  );
}

/** The cable behind a plug, once it's in. */
function Tail({ from, color }: { from: V3; color: string }) {
  const geo = useMemo(() => {
    const [x, y, z] = from;
    const side = Math.sign(x || 1);
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(x, y, z + 0.12), new THREE.Vector3(x + side * 0.25, y * 0.55, z + 0.7), new THREE.Vector3(x + side * 0.7, 0.06, Math.max(z, 1) + 0.9), new THREE.Vector3(side * 4.6, 0.06, 2.1)]), 30, 0.055, 8);
  }, [from, color]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <mesh geometry={geo}>
      <meshLambertMaterial color={color} />
    </mesh>
  );
}

function Rig({ cam }: { cam?: BenchData["cam"] }) {
  const { camera, size } = useThree();
  const [x, y, z] = cam?.at ?? [0, 4.4, 8];
  const look = cam?.look ?? [0, 1.2, 0];
  const aspect = size.width / size.height;
  useEffect(() => {
    // Back up on narrow screens until the whole bench fits.
    const k = Math.max(1, 1.28 / aspect);
    camera.position.set(look[0] + (x - look[0]) * k, look[1] + (y - look[1]) * k, look[2] + (z - look[2]) * k);
    camera.lookAt(look[0], look[1], look[2]);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the shape of the screen changes
  }, [camera, aspect]);
  return <OrbitControls target={look as V3} enablePan={false} enableZoom={false} minAzimuthAngle={-0.7} maxAzimuthAngle={0.7} minPolarAngle={0.6} maxPolarAngle={1.45} />;
}

/** A rogue that slips in while you work. It darts around; a tap or the Zap button resets it. */
function Intruder({ kind, left, onHit }: { kind: Job["rogue"]; left: number; onHit: () => void }) {
  const g = useRef<THREE.Group>(null);
  const kick = useRef(0);
  const was = useRef(left);
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    if (was.current !== left) {
      was.current = left;
      kick.current = 1;
    }
    kick.current = Math.max(0, kick.current - dt * 3);
    g.current!.position.set(Math.sin(t * 1.3) * 2.8, 2 + Math.sin(t * 2.1) * 0.7 + kick.current * 0.5, 1.9 + Math.cos(t * 1.7) * 0.4);
    g.current!.scale.setScalar(0.75 + kick.current * 0.25);
  });
  return (
    <group ref={g} onPointerDown={(e) => (e.stopPropagation(), onHit())}>
      <mesh visible={false}>
        <sphereGeometry args={[1.5, 10, 8]} />
      </mesh>
      <group position={[0, kind === "buzzer" ? 0 : -1, 0]}>
        <RogueBody kind={kind} calm={false} />
      </group>
    </group>
  );
}

function Friend({ look }: { look: DroneLook }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => void g.current!.position.set(-3.1 + Math.sin(clock.elapsedTime * 0.6) * 0.3, 3.2 + Math.sin(clock.elapsedTime * 2) * 0.12, 1.4));
  return (
    <group ref={g} rotation={[0.15, 0.7, 0]} scale={2.7}>
      <SoloUnit look={look} />
    </group>
  );
}

/* ------------------------------------------------------------ the steps */

type On = { onOk: () => void; onOops: () => void };
const btn = "min-h-12 w-full rounded-xl bg-white px-4 py-2.5 text-left font-semibold text-[var(--ink)] hover:bg-[#E4EAFB]";

function Options({ options, seed, ask, meter, onOk, onOops }: { options: Option[]; seed: number; ask?: string; meter?: string } & On) {
  const list = useMemo(() => shuffle(options, rng(seed)), [options, seed]);
  const [said, setSaid] = useState<Option | null>(null);
  return (
    <div>
      {meter && <p className="mb-4 rounded-xl border-2 border-[var(--line)] bg-[#050B1E] px-4 py-3 font-mono text-[15px] leading-relaxed text-[#8FF5E2]">{meter}</p>}
      {ask && <p className="mb-2.5 text-lg font-bold">{ask}</p>}
      <div className="space-y-2">
        {list.map((o) => (
          <button
            key={o.name}
            type="button"
            disabled={!!said?.ok}
            className={cn(btn, said === o && (o.ok ? "bg-[#8DEBC5] hover:bg-[#8DEBC5]" : "bg-[#FFB3A1] hover:bg-[#FFB3A1]"))}
            onClick={() => {
              setSaid(o);
              if (o.ok) sfx.right();
              else {
                sfx.wrong();
                onOops();
              }
            }}
          >
            {o.name}
            {o.note && <span className="block text-sm font-normal">{o.note}</span>}
          </button>
        ))}
      </div>
      <p className="mt-3 min-h-6 leading-relaxed" aria-live="polite">
        {said?.why}
      </p>
      {said?.ok && (
        <button type="button" className="lula-btn mt-3" onClick={onOk} autoFocus>
          Next
        </button>
      )}
    </div>
  );
}

function Hold({ secs, held, onHeld, onOk }: { secs: number; held: boolean; onHeld: (h: boolean) => void; onOk: () => void }) {
  const [t, setT] = useState(0);
  const ok = useRef(onOk);
  useEffect(() => void (ok.current = onOk));
  useEffect(() => {
    if (!held) return;
    const id = setInterval(() => setT((x) => Math.min(1, x + 0.05 / secs)), 50);
    return () => clearInterval(id);
  }, [held, secs]);
  const full = t >= 1;
  useEffect(() => {
    if (!full) return;
    sfx.right();
    ok.current();
  }, [full]);
  return (
    <button
      type="button"
      className="relative min-h-16 w-full touch-none overflow-hidden rounded-xl bg-white text-xl font-extrabold text-[var(--ink)]"
      onPointerDown={() => onHeld(true)}
      onPointerUp={() => onHeld(false)}
      onPointerLeave={() => onHeld(false)}
      onPointerCancel={() => onHeld(false)}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => (e.key === " " || e.key === "Enter") && (e.preventDefault(), onHeld(true))}
      onKeyUp={() => onHeld(false)}
    >
      <span className="absolute inset-y-0 left-0 bg-[var(--gold)]" style={{ width: `${t * 100}%` }} />
      <span className="relative">Hold</span>
    </button>
  );
}

function Dial({ s, value, onValue, onOk }: { s: Extract<Step, { do: "dial" }>; value: number; onValue: (v: number) => void; onOk: () => void }) {
  const good = value >= s.goal[0] - 1e-6 && value <= s.goal[1] + 1e-6;
  const mid = (s.goal[0] + s.goal[1]) / 2;
  const close = Math.max(0, 1 - Math.abs(value - mid) / ((s.max - s.min) * 0.45));
  const places = s.step < 0.1 ? 2 : s.step < 1 ? 1 : 0;
  const set = (v: number) => onValue(Math.max(s.min, Math.min(s.max, +v.toFixed(places))));
  return (
    <div>
      <p className="lula-shout text-center text-5xl tabular-nums">
        {value.toFixed(places)}
        <span className="ml-1.5 text-2xl">{s.unit}</span>
      </p>
      <div className="mt-3 flex h-4 gap-1" aria-hidden>
        {Array.from({ length: 10 }, (_, i) => (
          <span key={i} className="flex-1 rounded-sm" style={{ background: i < Math.round((good ? 1 : close * 0.9) * 10) ? (good ? "#45F0A0" : "#FFC93C") : "var(--line)" }} />
        ))}
      </div>
      <div className="mt-4 flex items-center gap-3">
        <button type="button" className="h-12 w-12 shrink-0 rounded-xl bg-white text-2xl font-bold text-[var(--ink)]" aria-label="Down a little" onClick={() => set(value - s.step)}>
          −
        </button>
        <input type="range" aria-label={s.unit} min={s.min} max={s.max} step={s.step} value={value} onChange={(e) => set(Number(e.target.value))} className="h-12 min-w-0 flex-1 accent-[#FFC93C]" />
        <button type="button" className="h-12 w-12 shrink-0 rounded-xl bg-white text-2xl font-bold text-[var(--ink)]" aria-label="Up a little" onClick={() => set(value + s.step)}>
          +
        </button>
      </div>
      <button type="button" className="lula-btn mt-4 w-full" disabled={!good} onClick={() => (sfx.right(), onOk())}>
        {good ? "Lock it in" : "Not there yet"}
      </button>
    </div>
  );
}

function Order({ s, seed, got, onPick }: { s: Extract<Step, { do: "order" }>; seed: number; got: number; onPick: (id: string) => void }) {
  const mix = useMemo(() => shuffle(s.items, rng(seed + 5)), [s, seed]);
  const paint = (it: (typeof s.items)[number]) => ({ background: it.stripe ? `repeating-linear-gradient(135deg, #fff 0 8px, ${it.color} 8px 16px)` : it.color });
  return (
    <div>
      <ol className="mb-4 flex gap-1.5">
        {s.items.map((it, i) => (
          <li key={it.id} className="flex h-10 flex-1 items-center justify-center rounded-md border-2 border-[var(--line)] text-sm font-bold" style={i < got ? paint(it) : undefined}>
            {i < got ? <span className="sr-only">{it.name}</span> : i + 1}
          </li>
        ))}
      </ol>
      <div className="grid grid-cols-2 gap-2">
        {mix.map((it) => {
          const used = s.items.indexOf(it) < got;
          return (
            <button key={it.id} type="button" disabled={used} onClick={() => onPick(it.id)} className="flex min-h-12 items-center gap-2.5 rounded-xl bg-white px-3 text-left text-[15px] font-semibold text-[var(--ink)] disabled:opacity-30">
              <span className="h-6 w-6 shrink-0 rounded-md border border-[#0F1E45]/20" style={paint(it)} />
              {it.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function StartUp({ s, onStuck, stuck, onOk }: { s: Extract<Step, { do: "start" }>; stuck: boolean; onStuck: () => void; onOk: () => void }) {
  const [n, setN] = useState(0);
  const waiting = !!s.stuck && n === 1 && stuck;
  const cb = useRef(onStuck);
  useEffect(() => void (cb.current = onStuck));
  const pause = n === 1 && !!s.stuck;
  useEffect(() => {
    if (pause) cb.current();
  }, [pause]);
  useEffect(() => {
    if (waiting || n >= s.lines.length) return;
    const id = setTimeout(() => (setN(n + 1), sfx.tick()), n === 0 ? 700 : 1000);
    return () => clearTimeout(id);
  }, [n, waiting, s]);
  return (
    <div aria-live="polite">
      <ul className="space-y-2 rounded-xl bg-[#050B1E] p-4 font-mono text-[15px] text-[#8FF5E2]">
        {s.lines.slice(0, n).map((l) => (
          <li key={l}>✓ {l}</li>
        ))}
        {n < s.lines.length && <li className="opacity-60">{waiting ? "Waiting for you" : "…"}</li>}
      </ul>
      {n >= s.lines.length && (
        <button type="button" className="lula-btn mt-4 w-full text-lg" onClick={onOk} autoFocus>
          Job done
        </button>
      )}
    </div>
  );
}

/* ------------------------------------------------------------- the bench */

export interface BenchProps {
  job: Job;
  seed: number;
  /** How many steps are done, by you or anyone on your crew. */
  step: number;
  crew: number;
  drone: DroneLook;
  onStep: (n: number) => void;
  onDone: () => void;
  onQuit: () => void;
  /** Asks friends to come help. Missing when there's nobody to ask. */
  onCall?: () => void;
}
export function Bench({ job, seed, step, crew, drone, onStep, onDone, onQuit, onCall }: BenchProps) {
  const bench = useMemo(() => job.make(rng(seed)), [job, seed]);
  const total = bench.steps.length;
  return (
    <div className="lula fixed inset-0 z-40 flex h-dvh flex-col bg-[var(--ink)]" style={{ minHeight: 0 }}>
      <div className="flex h-14 shrink-0 items-center gap-3 px-4" style={{ borderBottom: "4px solid var(--gold)" }}>
        <p className="lula-shout truncate text-lg">{bench.title}</p>
        <div className="mx-auto hidden h-2.5 w-56 overflow-hidden rounded-full bg-[var(--panel)] sm:block" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={step}>
          <span className="block h-full bg-[var(--gold)] transition-[width]" style={{ width: `${(step / total) * 100}%` }} />
        </div>
        <p className="ml-auto text-sm font-bold text-[var(--soft)] sm:ml-0">
          {crew > 0 ? `Crew of ${crew + 1}` : `Step ${Math.min(total, step + 1)} of ${total}`}
        </p>
        {onCall && (
          <button type="button" onClick={onCall} className="min-h-11 whitespace-nowrap rounded-lg bg-[var(--panel)] px-3 text-sm font-bold">
            Call friends
          </button>
        )}
        <button type="button" onClick={onQuit} aria-label="Step away from the bench" className="flex h-11 w-11 items-center justify-center rounded-lg hover:bg-[var(--panel)]">
          <X className="h-6 w-6" />
        </button>
      </div>
      {step < total && <Work key={step} job={job} bench={bench} seed={seed} step={step} drone={drone} onNext={() => (step + 1 >= total ? onDone() : onStep(step + 1))} />}
    </div>
  );
}

function Work({ job, bench, seed, step, drone, onNext }: { job: Job; bench: BenchData; seed: number; step: number; drone: DroneLook; onNext: () => void }) {
  const s = bench.steps[step];
  const total = bench.steps.length;
  // Two rogues slip in during a job, a third and two thirds of the way.
  const [rogue, setRogue] = useState(step === Math.ceil(total / 3) || step === Math.ceil((total * 2) / 3) ? 4 : 0);
  const [hint, setHint] = useState(false);
  const [oops, setOops] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [plugged, setPlugged] = useState<string[]>([]);
  const [got, setGot] = useState(0);
  const [held, setHeld] = useState(false);
  const [dial, setDial] = useState(s.do === "dial" ? s.from : 0);
  const [stuck, setStuck] = useState<"no" | "yes" | "fixed">("no");
  const [list, setList] = useState(false);
  const [name, setName] = useState<string | null>(null);
  const jammed = rogue > 0;
  useEffect(() => () => void (document.body.style.cursor = ""), []);

  const looks = useMemo(() => {
    const m = lookAt(bench, step);
    if (s.do === "cable" && plugged.length) {
      const after = lookAt({ ...bench, steps: [...bench.steps.slice(0, step), { ...s, fx: [], links: s.links.filter((l) => plugged.includes(l.from)) }] }, step + 1);
      for (const id of plugged) m.set(id, after.get(id)!);
    }
    return m;
  }, [bench, step, s, plugged]);
  const tails = useMemo(() => {
    const out: { id: string; color: string; from: V3 }[] = [];
    bench.steps.forEach((q, i) => {
      if (q.do === "cable" && i <= step) for (const l of q.links) if (i < step || plugged.includes(l.from)) out.push({ id: l.from, color: l.color === "#11141F" ? "#2B3147" : l.color, from: add(whole(bench.props, l.from), looks.get(l.from)!.move) });
    });
    return out;
  }, [bench, step, plugged, looks]);

  const wrong = () => {
    sfx.wrong();
    setOops((n) => n + 1);
    setHint(true);
  };
  const next = () => (sfx.right(), onNext());
  const pick = (id: string) => {
    if (s.do !== "order") return;
    if (s.items[got]?.id !== id) return wrong();
    sfx.tick();
    if (got + 1 === s.items.length) next();
    else setGot(got + 1);
  };
  const zap = () => {
    if (rogue <= 0) return;
    (rogue === 1 ? sfx.right : sfx.tick)();
    setRogue(rogue - 1);
  };
  function tap(id: string) {
    if (jammed) return;
    if (s.do === "tap") {
      if (id === s.on) next();
      else wrong();
    } else if (s.do === "start" && s.stuck && stuck === "yes") {
      if (id === s.stuck.on) {
        sfx.right();
        setStuck("fixed");
      } else wrong();
    } else if (s.do === "order" && s.items.some((i) => i.id === id)) pick(id);
    else if (s.do === "cable") {
      const left = s.links.filter((l) => !plugged.includes(l.from));
      if (left.some((l) => l.from === id)) {
        sfx.tick();
        setPicked(id);
      } else if (picked) {
        const l = left.find((x) => x.from === picked)!;
        // Links go in the order given: that's the safe order.
        if (l.to !== id || left[0] !== l) return wrong();
        setPicked(null);
        sfx.right();
        if (left.length === 1) onNext();
        else setPlugged([...plugged, l.from]);
      } else wrong();
    }
  }

  const nowDo = s.do === "start" && stuck === "yes" ? s.stuck! : s;
  const target: string[] =
    s.do === "tap" || s.do === "hold" ? [s.on] : s.do === "start" && stuck === "yes" ? [s.stuck!.on] : s.do === "order" ? [s.items[got].id] : s.do === "cable" ? (() => {
      const l = s.links.find((x) => !plugged.includes(x.from))!;
      return [picked === l.from ? l.to : l.from];
    })() : [];
  const tappable = s.do === "tap" || s.do === "cable" || (s.do === "start" && stuck === "yes");
  const names = bench.props.filter((p) => p.name && looks.get(p.id)!.show);

  return (
    <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
      <div className="relative min-h-0 flex-1 touch-none bg-[#28437E]">
        <Canvas dpr={[1, 1.75]} camera={{ fov: 42, position: bench.cam?.at ?? [0, 4.4, 8] }} aria-hidden>
          <color attach="background" args={["#28437E"]} />
          <hemisphereLight args={["#FFFFFF", "#5B6AA6", 2.3]} />
          <directionalLight position={[4, 9, 6]} intensity={1.7} color="#FFF1D9" />
          <Rig cam={bench.cam} />
          {bench.props
            .filter((p) => !p.parent)
            .map((p) => (
              <Part
                key={p.id}
                all={bench.props}
                p={p}
                looks={looks}
                live={s.do === "dial" && s.axis !== undefined ? { on: s.on, axis: s.axis, turn: dial * (s.per ?? 0) } : null}
                hint={hint && !jammed ? target : picked ? [picked] : []}
                onTap={tap}
                onPress={(id, down) => s.do === "hold" && !jammed && (id === s.on || !down) && setHeld(down)}
                onName={setName}
              />
            ))}
          {tails.map((t) => (
            <Tail key={t.id} from={t.from} color={t.color} />
          ))}
          <Friend look={drone} />
          {jammed && <Intruder kind={job.rogue} left={rogue} onHit={zap} />}
        </Canvas>
        {name && !jammed && <p className="pointer-events-none absolute left-1/2 top-4 -translate-x-1/2 rounded-lg bg-[var(--deep)] px-3 py-1.5 font-semibold">{name}</p>}
        {jammed && (
          <div role="alert" className="absolute inset-x-3 top-3 flex items-center justify-between gap-3 rounded-2xl bg-[#FF6B4A] p-3 pl-4 text-[var(--ink)]">
            <p className="text-lg font-extrabold leading-tight">
              A {BOT_NAMES[job.rogue].toLowerCase()} got in! Zap it to reset it.
              <span className="block text-sm font-semibold">{"●".repeat(rogue)}</span>
            </p>
            <button type="button" className="inline-flex min-h-14 items-center gap-2 rounded-xl bg-[var(--ink)] px-5 text-lg font-extrabold text-white" onClick={zap} autoFocus>
              <Zap className="h-6 w-6" aria-hidden /> Zap
            </button>
          </div>
        )}
      </div>

      <div className={cn("max-h-[52%] shrink-0 overflow-y-auto bg-[var(--deep)] p-5 lg:max-h-none lg:w-[25rem]", jammed && "pointer-events-none opacity-40")} inert={jammed}>
        <h2 className="text-2xl font-extrabold leading-tight" aria-live="polite">
          {nowDo.say}
        </h2>
        {hint ? (
          <p key={oops} className="mt-3 rounded-xl bg-[var(--panel)] p-3.5 leading-relaxed">
            <strong className="text-[var(--gold)]">{droneName(drone)}:</strong> {nowDo.tip}
          </p>
        ) : (
          <button type="button" className="mt-2 inline-flex min-h-11 items-center gap-2 font-semibold text-[var(--soft)] underline underline-offset-4 hover:text-white" onClick={() => setHint(true)}>
            <Lightbulb className="h-5 w-5" aria-hidden /> Ask {droneName(drone)}
          </button>
        )}
        <div className="mt-4">
          {(s.do === "pick" || s.do === "read") && <Options options={s.options} seed={seed + step} ask={s.do === "read" ? s.ask : undefined} meter={s.do === "read" ? s.meter : undefined} onOk={onNext} onOops={() => setHint(true)} />}
          {s.do === "hold" && <Hold secs={s.secs} held={held} onHeld={setHeld} onOk={onNext} />}
          {s.do === "dial" && <Dial s={s} value={dial} onValue={setDial} onOk={onNext} />}
          {s.do === "order" && <Order s={s} seed={seed} got={got} onPick={pick} />}
          {s.do === "start" && <StartUp s={s} stuck={stuck !== "fixed"} onStuck={() => setStuck((x) => (x === "no" ? "yes" : x))} onOk={onNext} />}
          {s.do === "cable" && (
            <p className="font-semibold text-[var(--soft)]" aria-live="polite">
              {picked ? "Now tap where it goes." : "Tap a cable, then tap where it goes."}
            </p>
          )}
          {tappable && (
            <div className="mt-4">
              <button type="button" className="min-h-11 text-sm font-semibold text-[var(--soft)] underline underline-offset-4" aria-expanded={list} onClick={() => setList(!list)}>
                {list ? "Hide the parts list" : "Pick from a list instead"}
              </button>
              {list && (
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {names.map((p) => (
                    <button key={p.id} type="button" onClick={() => tap(p.id)} className={cn("min-h-12 rounded-xl bg-white px-3 text-left text-sm font-semibold text-[var(--ink)]", picked === p.id && "bg-[var(--gold)]")}>
                      {p.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
