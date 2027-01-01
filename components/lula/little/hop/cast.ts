// The squad and the grumps. Each one is built from smooth shapes with shiny toy
// paint, big eyes, and hands and feet that float, so they can squash, stretch
// and run without any bones.

import * as THREE from "three";
import type { HeroId, WorldId } from "@/lib/lula/little/hop";
import { ball, brick, clay, ease, glow, part, toy } from "./kit";

export interface Pose {
  dt: number;
  t: number;
  /** 0 standing, 1 running flat out. */
  run: number;
  vy: number;
  ground: boolean;
  /** Above 0 while they celebrate. */
  cheer: number;
  /** Above 0 just after a bump. */
  dizzy: number;
}
export interface Puppet {
  root: THREE.Group;
  pose: (p: Pose) => void;
  /** They just touched down: squash. */
  land: () => void;
  /** For sparks and dust that match. */
  colors: string[];
}

const INK = "#141A3C";
const white = () => toy("#FFFFFF", { roughness: 0.18, clearcoat: 1 });
const basic = (color: string) => new THREE.MeshBasicMaterial({ color });

/** A big round eye that can blink. It looks down +z. */
function eye(r: number, at: [number, number, number], iris?: string) {
  const g = new THREE.Group();
  g.position.set(...at);
  g.add(ball(white(), [0, 0, 0], r));
  if (iris) g.add(ball(toy(iris, { roughness: 0.2 }), [0, 0, r * 0.52], [r * 0.62, r * 0.62, r * 0.55]));
  g.add(ball(toy(INK, { roughness: 0.15, clearcoat: 1 }), [0, 0, r * (iris ? 0.74 : 0.6)], [r * (iris ? 0.36 : 0.5), r * (iris ? 0.36 : 0.52), r * 0.42]));
  g.add(ball(basic("#FFFFFF"), [r * 0.22, r * 0.26, r * 0.98], r * 0.15));
  g.children.forEach((m) => (m.castShadow = false));
  return g;
}
/** A curved line. `up` is a frown. */
function curve(r: number, thick: number, color: string, at: [number, number, number], up = false, tilt = 0) {
  const m = part(new THREE.TorusGeometry(r, thick, 10, 28, Math.PI), basic(color), at, 1, [tilt, 0, up ? 0 : Math.PI]);
  m.castShadow = false;
  return m;
}

interface Parts {
  /** Everything that squashes. Feet are at 0. */
  body: THREE.Group;
  head: THREE.Group;
  hands: THREE.Object3D[];
  feet: THREE.Object3D[];
  eyes: THREE.Object3D[];
  /** Things on springs: antennas and tails. */
  wobbly: { it: THREE.Object3D; tail?: boolean }[];
  mouth?: THREE.Object3D;
  colors: string[];
}

function bolt(): Parts {
  const blue = toy("#2E7BFF"), pale = toy("#F4F7FF"), orange = toy("#FF8A1F"), glass = toy("#0E1638", { roughness: 0.1, clearcoat: 1 });
  const cyan = glow("#5CF2FF", 2.4);
  const body = new THREE.Group(), head = new THREE.Group();
  body.add(part(brick(0.56, 0.44, 0.46, 0.17), blue, [0, 0.36, 0]), part(brick(0.34, 0.22, 0.1, 0.045), pale, [0, 0.37, 0.2]), ball(glow("#FFB02E", 2), [0, 0.38, 0.262], 0.042));
  body.add(part(new THREE.CylinderGeometry(0.1, 0.12, 0.12, 24), glass, [0, 0.6, 0]));
  head.position.y = 0.88;
  head.add(part(brick(0.82, 0.6, 0.64, 0.23), blue), part(brick(0.64, 0.36, 0.14, 0.07), glass, [0, 0, 0.27]));
  const eyes = [-0.15, 0.15].map((x) => part(new THREE.CapsuleGeometry(0.048, 0.075, 6, 16), cyan, [x, 0.02, 0.338]));
  eyes.forEach((e) => (e.castShadow = false));
  const mouth = curve(0.05, 0.013, "#5CF2FF", [0, -0.085, 0.342]);
  head.add(...eyes, mouth);
  for (const x of [-1, 1]) head.add(part(new THREE.CylinderGeometry(0.11, 0.11, 0.1, 28), orange, [x * 0.43, 0, 0], 1, [0, 0, Math.PI / 2]), ball(pale, [x * 0.485, 0, 0], 0.055));
  const antenna = new THREE.Group();
  antenna.position.set(0, 0.29, 0);
  antenna.add(part(new THREE.CylinderGeometry(0.018, 0.018, 0.2, 10), glass, [0, 0.1, 0]), ball(glow("#FF8A1F", 2.2), [0, 0.24, 0], 0.065));
  head.add(antenna);
  const hands = [-1, 1].map(() => ball(pale, [0, 0, 0], [0.12, 0.115, 0.12]));
  const feet = [-1, 1].map(() => part(brick(0.24, 0.17, 0.34, 0.075), orange));
  return { body, head, hands, feet, eyes, wobbly: [{ it: antenna }], mouth, colors: ["#2E7BFF", "#5CF2FF", "#FF8A1F"] };
}

function rex(): Parts {
  const green = toy("#3CC85E"), tum = toy("#FFF1A8"), orange = toy("#FF7A2F"), dark = basic("#1C5A2E");
  const body = new THREE.Group(), head = new THREE.Group();
  body.add(ball(green, [0, 0.36, 0], [0.3, 0.33, 0.29]), ball(tum, [0, 0.33, 0.085], [0.225, 0.245, 0.225]));
  const spike = new THREE.ConeGeometry(0.075, 0.19, 24);
  body.add(part(spike, orange, [0, 0.5, -0.27], 1, [-1.05, 0, 0]), part(spike, orange, [0, 0.33, -0.31], 0.85, [-1.5, 0, 0]));
  const tail = new THREE.Group();
  tail.position.set(0, 0.24, -0.22);
  [[0.155, -0.08, 0], [0.12, -0.25, 0.03], [0.088, -0.39, 0.075], [0.058, -0.5, 0.13]].forEach(([r, z, y]) => tail.add(ball(green, [0, y, z], r)));
  tail.add(part(spike, orange, [0, 0.19, -0.56], 0.55, [-0.9, 0, 0]));
  body.add(tail);
  head.position.y = 0.84;
  head.add(ball(green, [0, 0, 0], [0.37, 0.335, 0.355]), ball(green, [0, -0.075, 0.27], [0.25, 0.175, 0.21]));
  for (const x of [-1, 1]) {
    const nose = ball(dark, [x * 0.075, -0.01, 0.462], 0.021);
    const cheek = ball(clay("#FF9FA8"), [x * 0.255, -0.06, 0.2], [0.065, 0.045, 0.04]);
    const tooth = part(new THREE.ConeGeometry(0.03, 0.065, 16), white(), [x * 0.1, -0.215, 0.36], 1, [Math.PI, 0, 0]);
    [nose, cheek, tooth].forEach((m) => (m.castShadow = false));
    head.add(nose, cheek, tooth);
  }
  const eyes = [-0.15, 0.15].map((x) => eye(0.112, [x, 0.115, 0.255]));
  const mouth = curve(0.13, 0.013, "#1C5A2E", [0, -0.1, 0.395], false, -0.55);
  head.add(...eyes, mouth, part(spike, orange, [0, 0.33, -0.03], 1, [-0.12, 0, 0]), part(spike, orange, [0, 0.25, -0.22], 0.95, [-0.75, 0, 0]));
  const hands = [-1, 1].map(() => ball(green, [0, 0, 0], 0.1));
  const feet = [-1, 1].map(() => {
    const f = new THREE.Group();
    f.add(ball(green, [0, 0, 0], [0.14, 0.1, 0.2]));
    for (const x of [-0.08, 0, 0.08]) f.add(ball(white(), [x, -0.02, 0.18], 0.034));
    return f;
  });
  return { body, head, hands, feet, eyes, wobbly: [{ it: tail, tail: true }], mouth, colors: ["#3CC85E", "#FFF1A8", "#FF7A2F"] };
}

function zig(): Parts {
  const purple = toy("#8A5CFF"), pale = toy("#CDB8FF"), lime = toy("#B5F03A");
  const body = new THREE.Group(), head = new THREE.Group();
  body.add(ball(purple, [0, 0.36, 0], [0.29, 0.32, 0.28]), ball(pale, [0, 0.32, 0.095], [0.205, 0.22, 0.2]));
  head.position.y = 0.84;
  head.add(ball(purple, [0, 0, 0], [0.38, 0.345, 0.36]));
  [[0.21, 0.2, -0.12, 0.085], [-0.17, 0.24, -0.1, 0.06], [-0.27, 0.07, -0.19, 0.075], [0.1, 0.12, -0.3, 0.06]].forEach(([x, y, z, r]) => head.add(ball(pale, [x, y, z], [r, r, r * 0.6], [0, Math.atan2(x, z), 0])));
  for (const x of [-1, 1]) head.add(part(new THREE.ConeGeometry(0.1, 0.24, 24), pale, [x * 0.39, 0.03, -0.02], [1, 1, 0.45], [0, 0, -x * 1.15]));
  const eyes = [eye(0.185, [0, 0.045, 0.255], "#B5F03A")];
  const mouth = curve(0.1, 0.014, "#2B1766", [0, -0.16, 0.3], false, -0.25);
  const tooth = part(brick(0.055, 0.06, 0.03, 0.014), white(), [0.035, -0.225, 0.315]);
  tooth.castShadow = false;
  head.add(...eyes, mouth, tooth);
  const wobbly = [-1, 1].map((x) => {
    const a = new THREE.Group();
    a.position.set(x * 0.17, 0.29, 0);
    a.rotation.z = -x * 0.35;
    a.add(part(new THREE.CylinderGeometry(0.02, 0.026, 0.22, 10), purple, [0, 0.11, 0]), ball(glow("#B5F03A", 1.8), [0, 0.25, 0], 0.07));
    head.add(a);
    return { it: a };
  });
  const hands = [-1, 1].map(() => ball(purple, [0, 0, 0], 0.105));
  const feet = [-1, 1].map(() => ball(lime, [0, 0, 0], [0.145, 0.105, 0.2]));
  return { body, head, hands, feet, eyes, wobbly, mouth, colors: ["#8A5CFF", "#B5F03A", "#CDB8FF"] };
}

const MAKE: Record<HeroId, () => Parts> = { bolt, rex, zig };

export function hero(id: HeroId): Puppet {
  const p = MAKE[id]();
  const root = new THREE.Group(), lean = new THREE.Group();
  p.body.add(p.head);
  lean.add(p.body, ...p.hands, ...p.feet);
  root.add(lean);
  const headY = p.head.position.y;
  const rest = p.wobbly.map((w) => w.it.rotation.clone());
  let [phase, squash, push, blink, wink, swing, bend] = [0, 1, 0, 2, 0, 0, 0];
  const pose = ({ dt, t, run, vy, ground, cheer, dizzy }: Pose) => {
    phase += dt * (7 + run * 9) * run;
    const [s, c] = [Math.sin(phase), Math.cos(phase)];
    const air = ground ? 0 : 1;
    // Squash and stretch on a spring.
    const want = ground ? 1 + Math.sin(t * 2.6) * 0.018 * (1 - run) : 1 + THREE.MathUtils.clamp(vy * 0.016, -0.1, 0.17);
    push += ((want - squash) * 190 - push * 15) * dt;
    squash = THREE.MathUtils.clamp(squash + push * dt, 0.6, 1.35);
    const wide = 1 / Math.sqrt(squash);
    p.body.scale.set(wide, squash, wide);
    p.body.position.y = ground ? Math.abs(s) * 0.055 * run : 0;
    bend = ease(bend, ground ? run * 0.2 : THREE.MathUtils.clamp(-vy * 0.018, -0.2, 0.25), 10, dt);
    lean.rotation.x = bend;
    lean.rotation.z = dizzy > 0 ? Math.sin(t * 26) * 0.16 * Math.min(1, dizzy * 3) : 0;
    p.head.position.y = headY + (ground ? Math.sin(phase * 2 + 0.6) * 0.012 * run : 0);
    p.head.rotation.x = cheer > 0 ? -0.22 : ground ? -bend * 0.5 : THREE.MathUtils.clamp(vy * 0.012, -0.12, 0.18);
    p.head.rotation.z = cheer > 0 ? Math.sin(t * 12) * 0.1 : 0;
    // Feet step in little circles. In the air they tuck.
    p.feet.forEach((f, i) => {
      const side = i ? 1 : -1, a = side * s, b = side * c;
      const y = air ? 0.16 + (vy > 0 ? 0.05 : -0.03) * side : 0.085 + Math.max(0, a) * 0.17 * run;
      const z = air ? side * 0.09 - 0.03 : b * 0.21 * run;
      f.position.set(side * 0.16, ease(f.position.y, y, 22, dt), ease(f.position.z, z, 22, dt));
      f.rotation.x = air ? 0.5 : -Math.max(0, a) * 0.7 * run;
    });
    // Hands swing the other way, and go up to cheer or to jump.
    swing = ease(swing, cheer > 0 ? 1 : air && vy > 0 ? 0.75 : 0, 12, dt);
    p.hands.forEach((h, i) => {
      const side = i ? 1 : -1;
      const idle = Math.sin(t * 2.6 + i) * 0.015;
      const y = 0.4 + idle + Math.abs(c) * 0.03 * run + swing * (0.52 + Math.sin(t * 14 + i * 2) * 0.05 * (cheer > 0 ? 1 : 0)) + (air && vy <= 0 ? 0.12 : 0);
      const z = -side * c * 0.24 * run * (1 - swing) + 0.04;
      h.position.set(side * (0.4 + swing * 0.06 + (air && vy <= 0 ? 0.08 : 0)), y, z);
    });
    // Blink now and then. Happy eyes squint.
    blink -= dt;
    if (blink < 0) [blink, wink] = [1.8 + Math.random() * 2.6, 0.13];
    wink = Math.max(0, wink - dt);
    const lid = cheer > 0 ? 0.55 : dizzy > 0 ? 0.45 : wink > 0 ? 0.12 : 1;
    p.eyes.forEach((e) => (e.scale.y = ease(e.scale.y, lid, 40, dt)));
    if (p.mouth) p.mouth.scale.setScalar(ease(p.mouth.scale.x, cheer > 0 ? 1.5 : 1, 14, dt));
    // Antennas and tails lag behind.
    p.wobbly.forEach((w, i) => {
      if (w.tail) {
        w.it.rotation.y = Math.sin(t * (4 + run * 7)) * (0.28 + run * 0.25);
        w.it.rotation.x = rest[i].x + THREE.MathUtils.clamp(vy * 0.02, -0.3, 0.3);
      } else {
        w.it.rotation.x = ease(w.it.rotation.x, rest[i].x - run * 0.45 + THREE.MathUtils.clamp(vy * 0.03, -0.5, 0.5) + Math.sin(t * 9 + i) * 0.05, 9, dt);
      }
    });
  };
  return { root, pose, land: () => void (push = -5.5), colors: p.colors };
}

const GRUMPS: Record<WorldId, [body: string, horn: string]> = { hills: ["#8E4FA8", "#FFE9B0"], lava: ["#E5482E", "#3A2230"], dock: ["#1FB6C9", "#F5F0FF"] };
export interface Grump {
  root: THREE.Group;
  pose: (dt: number, t: number, dir: number) => void;
  /** Bopped on the head. */
  flat: () => void;
  color: string;
}
export function grump(world: WorldId): Grump {
  const [skin, hornColor] = GRUMPS[world];
  const root = new THREE.Group(), body = new THREE.Group();
  const fur = toy(skin, { roughness: 0.6, clearcoat: 0.25 }), horn = toy(hornColor), ink = toy(INK);
  body.add(ball(fur, [0, 0.4, 0], [0.45, 0.4, 0.42]));
  for (const x of [-1, 1]) {
    body.add(part(new THREE.ConeGeometry(0.085, 0.22, 20), horn, [x * 0.24, 0.78, 0], 1, [0, 0, -x * 0.4]));
    body.add(eye(0.105, [x * 0.15, 0.47, 0.34]));
    const brow = part(brick(0.2, 0.06, 0.07, 0.025), ink, [x * 0.155, 0.6, 0.38], 1, [0.2, 0, x * 0.5]);
    brow.castShadow = false;
    body.add(brow);
  }
  body.add(curve(0.09, 0.016, INK, [0, 0.24, 0.395], true));
  const feet = [-1, 1].map((x) => ball(ink, [x * 0.18, 0.06, 0.05], [0.13, 0.075, 0.17]));
  root.add(body, ...feet);
  let down = 0;
  return {
    root,
    color: skin,
    flat: () => void (down = 0.0001),
    pose: (dt, t, dir) => {
      if (down) {
        down += dt;
        body.scale.set(1 + Math.min(0.5, down * 5), Math.max(0.12, 1 - down * 7), 1 + Math.min(0.5, down * 5));
        if (down > 0.35) root.scale.setScalar(Math.max(0.001, 1 - (down - 0.35) * 6));
        if (down > 0.52) root.visible = false;
        return;
      }
      const s = Math.sin(t * 9);
      body.position.y = Math.abs(s) * 0.05;
      body.rotation.z = s * 0.07;
      body.scale.set(1 + Math.abs(s) * 0.03, 1 - Math.abs(s) * 0.04, 1);
      feet.forEach((f, i) => (f.position.z = 0.05 + (i ? s : -s) * 0.09));
      root.rotation.y = ease(root.rotation.y, dir * 0.9, 8, dt);
    },
  };
}

export interface King {
  root: THREE.Group;
  pose: (dt: number, t: number) => void;
  /** A block just hit him. */
  hit: () => void;
  /** They picked the wrong block. */
  laugh: () => void;
  /** Beaten: he spins off into the sky. */
  out: () => void;
  beaten: () => boolean;
}
/** The Grump King: a big grump with a crown, riding a pod that floats. */
export function king(world: WorldId): King {
  const [skin, hornColor] = GRUMPS[world];
  const root = new THREE.Group(), pod = new THREE.Group(), body = new THREE.Group();
  const fur = toy(skin, { roughness: 0.6, clearcoat: 0.25 }), horn = toy(hornColor), ink = toy(INK), gold = toy("#FFC93A", { metalness: 0.6, roughness: 0.25 });
  body.add(ball(fur, [0, 0.52, 0], [0.6, 0.54, 0.56]));
  const eyes: THREE.Object3D[] = [];
  for (const x of [-1, 1]) {
    body.add(part(new THREE.ConeGeometry(0.1, 0.3, 20), horn, [x * 0.42, 0.95, 0], 1, [0, 0, -x * 0.7]));
    const e = eye(0.15, [x * 0.2, 0.62, 0.46]);
    eyes.push(e);
    const brow = part(brick(0.3, 0.08, 0.09, 0.03), ink, [x * 0.21, 0.81, 0.5], 1, [0.2, 0, x * 0.55]);
    brow.castShadow = false;
    body.add(e, brow);
  }
  body.add(curve(0.13, 0.022, INK, [0, 0.3, 0.53], true));
  // The crown.
  body.add(part(new THREE.CylinderGeometry(0.3, 0.27, 0.16, 24, 1, true), gold, [0, 1.08, 0]));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + Math.PI / 2;
    body.add(part(new THREE.ConeGeometry(0.08, 0.22, 12), gold, [Math.cos(a) * 0.27, 1.25, Math.sin(a) * 0.27]), ball(glow(i % 2 ? "#FF4D5E" : "#5CE1FF", 1.6), [Math.cos(a) * 0.29, 1.09, Math.sin(a) * 0.29], 0.045));
  }
  body.position.y = 0.12;
  // The pod: a shiny bowl with a ring of lamps and a jet underneath.
  const shell = toy("#4B4F73", { metalness: 0.55, roughness: 0.28, side: THREE.DoubleSide });
  pod.add(part(new THREE.SphereGeometry(0.98, 40, 20, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), shell, [0, 0.36, 0], [1, 0.66, 1]), part(new THREE.TorusGeometry(0.98, 0.1, 14, 48), gold, [0, 0.36, 0], 1, [Math.PI / 2, 0, 0]));
  const lamps = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2;
    const lamp = ball(glow("#FFE45C", 2), [Math.cos(a) * 0.98, 0.3, Math.sin(a) * 0.98], 0.085);
    pod.add(lamp);
    return lamp.material as THREE.MeshStandardMaterial;
  });
  const jet = part(new THREE.ConeGeometry(0.3, 0.9, 20), new THREE.MeshBasicMaterial({ color: "#8DEBFF", transparent: true, opacity: 0.8, toneMapped: false }), [0, -0.6, 0], 1, [Math.PI, 0, 0]);
  jet.castShadow = false;
  pod.add(jet, body);
  root.add(pod);
  root.scale.setScalar(1.55);
  let [hurt, fun, gone] = [0, 0, 0];
  return {
    root,
    hit: () => void (hurt = 0.9),
    laugh: () => void (fun = 0.9),
    out: () => void (gone = 0.001),
    beaten: () => gone > 0,
    pose: (dt, t) => {
      hurt = Math.max(0, hurt - dt);
      fun = Math.max(0, fun - dt);
      jet.scale.y = 1 + Math.sin(t * 31) * 0.25;
      lamps.forEach((m, i) => (m.emissiveIntensity = hurt > 0 ? (Math.sin(t * 50) > 0 ? 4 : 0.2) : 1.2 + Math.sin(t * 5 + i * 0.8) * 1));
      body.position.y = 0.12 + (fun > 0 ? Math.abs(Math.sin(t * 16)) * 0.14 : 0);
      body.scale.set(1 + hurt * 0.25, 1 - hurt * 0.3, 1 + hurt * 0.25);
      eyes.forEach((e) => (e.scale.y = ease(e.scale.y, hurt > 0 ? 0.35 : fun > 0 ? 0.6 : 1, 30, dt)));
      if (gone) {
        gone += dt;
        root.position.x += dt * (3 + gone * 7);
        root.position.y += dt * (2 + gone * 12);
        pod.rotation.z -= dt * 13;
        root.scale.setScalar(Math.max(0.001, 1.55 * (1 - gone / 1.7)));
        if (gone > 1.7) root.visible = false;
      } else pod.rotation.z = Math.sin(t * 1.7) * 0.09 + (hurt > 0 ? Math.sin(hurt * 34) * hurt * 0.7 : 0);
    },
  };
}
