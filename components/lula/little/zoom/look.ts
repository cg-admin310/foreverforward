// How Zoom Crew looks: flat cartoon shading with dark outlines, bold stripes and
// a road that rolls over hills and leans into bends. Nothing here knows the rules.

import * as THREE from "three";
import { brick, many, painted, part, popFont, rnd } from "../hop/kit";
import type { CupId } from "@/lib/lula/little/zoom";

/* The bend: the whole world curves away from the camera, so a straight road feels like hills and turns */

export const BEND = { value: new THREE.Vector2() };
function bent(m: THREE.Material) {
  if (m.userData.bent || m instanceof THREE.SpriteMaterial) return;
  m.userData.bent = true;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uBend = BEND;
    sh.vertexShader = `uniform vec2 uBend;\n${sh.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\n  float bendZ = mvPosition.z * mvPosition.z;\n  mvPosition.x += uBend.x * bendZ;\n  mvPosition.y += uBend.y * bendZ;\n  gl_Position = projectionMatrix * mvPosition;")}`;
  };
}
/** Everything under `o` bends with the road. Things marked `still` (the sky) don't. */
export function bend<T extends THREE.Object3D>(o: T): T {
  o.traverse((x) => {
    const m = (x as THREE.Mesh).material;
    if (m && !x.userData.still) for (const k of [m].flat()) bent(k);
  });
  return o;
}

/* Paint */

const STEPS = new THREE.DataTexture(new Uint8Array([120, 120, 120, 255, 205, 205, 205, 255, 255, 255, 255, 255]), 3, 1);
STEPS.minFilter = STEPS.magFilter = THREE.NearestFilter;
STEPS.needsUpdate = true;
/** Cartoon paint: three flat tones, no shine. */
export const ink = (color: string, more: THREE.MeshToonMaterialParameters = {}) => new THREE.MeshToonMaterial({ color, gradientMap: STEPS, ...more });
/** Paint that ignores the light: signs, lights, stripes. */
// A touch under full white, so white paint stays paint and only `shine` glows.
export const flat = (color: string, more: THREE.MeshBasicMaterialParameters = {}) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(0.88), ...more });
/** Paint that glows: flames, lamps, the sun. */
const shine = (color: string, more: THREE.MeshBasicMaterialParameters = {}) => new THREE.MeshBasicMaterial({ color, ...more });
const LINE = "#161B36";
/** The white `flat` paints with. */
const WHITE = new THREE.Color("#FFFFFF").multiplyScalar(0.88);
/** A dark edge around a shape, the way a cartoon is drawn. */
const OUT = new THREE.MeshBasicMaterial({ color: LINE, side: THREE.BackSide });
export function edge<T extends THREE.Mesh>(m: T, by = 0.06): T {
  const o = new THREE.Mesh(m.geometry, OUT);
  o.scale.setScalar(1 + by);
  m.add(o);
  m.castShadow = false;
  return m;
}
const BALL = new THREE.SphereGeometry(1, 28, 20);
const CONE = new THREE.ConeGeometry(1, 2, 20);
const TUBE = new THREE.CylinderGeometry(1, 1, 1, 24);
type V3 = [number, number, number];
const p = (g: THREE.BufferGeometry, m: THREE.Material, at: V3, size: number | V3 = 1, turn?: V3) => {
  const x = part(g, m, at, size, turn);
  x.castShadow = false;
  return x;
};

/* Drivers: four animals, round heads, big eyes */

export type DriverId = "kit" | "pip" | "bram" | "rook";
function eyes(head: THREE.Group, y: number, wide: number, z: number) {
  for (const s of [-1, 1]) {
    head.add(p(BALL, flat("#FFFFFF"), [s * wide, y, z], [0.15, 0.18, 0.1]), p(BALL, flat(LINE), [s * wide, y, z - 0.07], [0.075, 0.1, 0.06]), p(BALL, flat("#FFFFFF"), [s * wide + 0.03, y + 0.05, z - 0.12], 0.028));
  }
}
function driver(id: DriverId, color: string) {
  const head = new THREE.Group();
  const fur = { kit: "#F6B33A", pip: "#25305C", bram: "#9A5B34", rook: "#8D93A6" }[id];
  head.add(edge(p(BALL, ink(fur), [0, 0, 0], [0.52, 0.5, 0.5])));
  // They face the way they drive: forward is away from the camera, so faces point to -z.
  if (id === "kit") {
    for (const s of [-1, 1]) head.add(edge(p(BALL, ink(fur), [s * 0.36, 0.42, 0.05], [0.15, 0.17, 0.08])), p(BALL, flat(LINE), [s * 0.19, -0.04, -0.47], [0.03, 0.13, 0.03]));
    head.add(p(BALL, ink("#FFF6E0"), [0, -0.16, -0.4], [0.24, 0.17, 0.16]), p(BALL, flat(LINE), [0, -0.09, -0.55], [0.07, 0.05, 0.04]));
    eyes(head, 0.1, 0.2, -0.43);
  } else if (id === "pip") {
    head.add(p(BALL, ink("#FFFFFF"), [0, -0.05, -0.2], [0.42, 0.4, 0.34]), edge(p(CONE, ink("#FF9A1F"), [0, -0.08, -0.6], [0.11, 0.13, 0.11], [-Math.PI / 2, 0, 0]), 0.1));
    eyes(head, 0.12, 0.19, -0.47);
  } else if (id === "bram") {
    for (const s of [-1, 1]) head.add(edge(p(BALL, ink(fur), [s * 0.38, 0.38, 0.02], 0.17)), p(BALL, ink("#E3B489"), [s * 0.38, 0.38, -0.06], 0.1));
    head.add(p(BALL, ink("#E3B489"), [0, -0.15, -0.4], [0.24, 0.19, 0.18]), p(BALL, flat(LINE), [0, -0.07, -0.57], [0.08, 0.06, 0.04]));
    eyes(head, 0.1, 0.19, -0.44);
  } else {
    for (const s of [-1, 1]) head.add(edge(p(CONE, ink("#5B6076"), [s * 0.33, 0.45, 0.03], [0.13, 0.13, 0.08]), 0.1));
    head.add(p(BALL, flat("#2B2F45"), [0, 0.09, -0.3], [0.47, 0.15, 0.25]), p(BALL, ink("#F1F2F6"), [0, -0.18, -0.4], [0.22, 0.16, 0.16]), p(BALL, flat(LINE), [0, -0.12, -0.55], [0.06, 0.05, 0.04]));
    eyes(head, 0.1, 0.2, -0.46);
  }
  // A helmet stripe and a scarf that streams out behind, in their color.
  head.add(p(TUBE, ink(color), [0, 0.3, 0.12], [0.5, 0.1, 0.44], [0.5, 0, 0]));
  const scarf = new THREE.Group();
  const tail = Array.from({ length: 4 }, (_, i) => edge(p(BALL, ink(color), [0, 0, 0.16 + i * 0.26], [0.13 - i * 0.015, 0.05, 0.16]), 0.12));
  scarf.add(edge(p(TUBE, ink(color), [0, 0, 0], [0.3, 0.13, 0.3]), 0.1), ...tail);
  scarf.position.set(0, -0.44, 0.02);
  head.add(scarf);
  return { head, tail };
}

/* Karts */

const WHEEL = new THREE.CylinderGeometry(0.42, 0.42, 0.36, 18);
export interface Kart {
  root: THREE.Group;
  /** Every frame: how fast it's going, which way it's turning, and whether the rocket is lit. */
  pose: (dt: number, t: number, speed: number, steer: number, boost: boolean) => void;
  /** A happy bounce of the head. */
  cheer: () => void;
}
export function kart(id: DriverId, color: string, number: string): Kart {
  const root = new THREE.Group(), body = new THREE.Group();
  const paint = ink(color);
  body.add(
    edge(p(brick(1.55, 0.42, 2.5, 0.2), paint, [0, 0.52, 0]), 0.05),
    edge(p(brick(1.05, 0.3, 0.9, 0.14), paint, [0, 0.5, -1.45]), 0.07),
    p(brick(0.34, 0.06, 2.3, 0.02), flat("#FFFFFF"), [0, 0.745, -0.2]),
    edge(p(brick(1.1, 0.5, 0.2, 0.08), ink("#2B2F45"), [0, 0.95, 0.72]), 0.06),
    edge(p(brick(1.75, 0.1, 0.46, 0.04), paint, [0, 1.32, 1.12]), 0.08),
    p(brick(0.1, 0.5, 0.1, 0.03), ink("#2B2F45"), [-0.55, 1.03, 1.12]),
    p(brick(0.1, 0.5, 0.1, 0.03), ink("#2B2F45"), [0.55, 1.03, 1.12]),
    edge(p(TUBE, ink("#3A3F5C"), [0, 0.5, 1.32], [0.17, 0.3, 0.17], [Math.PI / 2, 0, 0]), 0.1),
  );
  // Its number, on the back where the player sees it.
  const plate = p(new THREE.PlaneGeometry(0.62, 0.42), flat("#FFFFFF", { map: painted(128, 88, (c, w, h) => {
    c.fillStyle = "#FFFFFF";
    c.fillRect(0, 0, w, h);
    c.fillStyle = LINE;
    c.font = `700 70px ${popFont()}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(number, w / 2, h / 2 + 5);
  }) }), [0, 0.62, 1.27]);
  body.add(plate);
  const flame = p(CONE, flat("#FFB21F"), [0, 0.5, 1.9], [0.2, 0.5, 0.2], [Math.PI / 2, 0, 0]);
  const core = p(CONE, shine("#FFFFFF"), [0, 0, 0], [0.5, 0.6, 0.5]);
  flame.add(core);
  body.add(flame);
  const who = driver(id, color);
  who.head.position.set(0, 1.42, 0.05);
  body.add(who.head);
  const wheels = ([[-0.92, -0.85], [0.92, -0.85], [-0.95, 0.85], [0.95, 0.85]] as const).map(([x, z]) => {
    const hold = new THREE.Group();
    const w = edge(p(WHEEL, ink("#2B2F45"), [0, 0, 0], 1, [0, 0, Math.PI / 2]), 0.08);
    w.add(p(TUBE, flat("#F4F5FA"), [0, 0, 0], [0.2, 0.4, 0.2]));
    hold.add(w);
    hold.position.set(x, 0.42, z);
    root.add(hold);
    return { hold, w, front: z < 0 };
  });
  const shade = p(new THREE.CircleGeometry(1, 24), flat("#000000", { transparent: true, opacity: 0.22, depthWrite: false }), [0, 0.03, 0.1], [1.35, 1.9, 1], [-Math.PI / 2, 0, 0]);
  root.add(body, shade);
  let [lean, joy] = [0, 0];
  return {
    root,
    cheer: () => void (joy = 1),
    pose: (dt, t, speed, steer, boost) => {
      lean += (steer - lean) * Math.min(1, dt * 9);
      joy = Math.max(0, joy - dt * 1.3);
      body.rotation.z = -lean * 0.16;
      body.rotation.y = -lean * 0.22;
      body.position.y = Math.abs(Math.sin(t * 31)) * 0.018 * Math.min(1, speed / 12);
      for (const w of wheels) {
        w.w.rotation.x -= speed * dt * 2.3;
        if (w.front) w.hold.rotation.y = -lean * 0.5;
      }
      who.head.position.y = 1.42 + Math.abs(Math.sin(joy * 9)) * 0.22 * joy;
      who.head.rotation.z = Math.sin(t * 2.1) * 0.04 - lean * 0.18;
      who.tail.forEach((s, i) => {
        s.position.x = Math.sin(t * 11 - i * 0.9) * 0.05 * (i + 1) * Math.min(1, speed / 10) + lean * 0.09 * (i + 1);
        s.position.y = speed < 2 ? -0.1 * (i + 1) : Math.sin(t * 13 - i) * 0.03;
      });
      flame.visible = boost;
      flame.scale.set(0.2 + Math.sin(t * 50) * 0.04, 0.5 + Math.sin(t * 37) * 0.14, 0.2);
      shade.position.y = 0.03 - root.position.y;
    },
  };
}

/* Words and numbers on things */

const SIGNS = ["#E5383B", "#2E7BFF", "#F2A30F"];
function label(text: string, back: string, wide: number, shape: "board" | "hex" = "board") {
  return painted(Math.round(256 * wide), 256, (c, w, h) => {
    c.fillStyle = back;
    c.strokeStyle = "#FFFFFF";
    c.lineWidth = 16;
    c.beginPath();
    if (shape === "board") c.roundRect(10, 10, w - 20, h - 20, 44);
    else for (let i = 0; i < 6; i++) c.lineTo(w / 2 + Math.cos((i * Math.PI) / 3) * (w / 2 - 12), h / 2 + Math.sin((i * Math.PI) / 3) * (h / 2 - 12));
    c.closePath();
    c.fill();
    c.stroke();
    let size = 150;
    c.font = `700 ${size}px ${popFont()}`;
    while (size > 50 && c.measureText(text).width > w - 70) c.font = `700 ${(size -= 6)}px ${popFont()}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.lineJoin = "round";
    c.lineWidth = 14;
    c.strokeStyle = LINE;
    c.strokeText(text, w / 2, h / 2 + 8);
    c.fillStyle = "#FFFFFF";
    c.fillText(text, w / 2, h / 2 + 8);
  });
}
const wideOf = (text: string) => (/^\d+$/.test(text) ? (text.length > 2 ? 1.25 : 1) : text.length < 3 ? 1 : 1.55);

/** One lane of a question: an arch to drive under, or a ramp to fly off, with an answer on it. */
export function lane(text: string, i: number, ramp: boolean) {
  const root = new THREE.Group();
  const wide = wideOf(text);
  const board = p(new THREE.PlaneGeometry(1.5 * wide, 1.5), flat("#FFFFFF", { map: label(text, SIGNS[i], wide), transparent: true }), [0, 3.5, 0]);
  const posts = [-1.18, 1.18].map((x) => edge(p(TUBE, ink(SIGNS[i]), [x, 1.5, 0], [0.11, 3, 0.11]), 0.12));
  root.add(board, ...posts, edge(p(brick(2.6, 0.22, 0.22, 0.06), ink(SIGNS[i]), [0, 2.95, 0]), 0.1));
  if (ramp) {
    const slope = edge(p(brick(2.3, 0.16, 3.6, 0.05), ink("#FFD23F"), [0, 0.52, 1.9], 1, [0.3, 0, 0]), 0.03);
    slope.add(p(brick(0.5, 0.02, 3.2, 0.005), flat("#E5383B"), [0, 0.09, 0]));
    root.add(slope);
  }
  // The wrong way: a stack of tires that stops you, softly.
  const wall = new THREE.Group();
  for (let k = 0; k < 3; k++) wall.add(edge(p(new THREE.TorusGeometry(0.42, 0.2, 10, 20), ink(k % 2 ? "#F4F5FA" : "#E5383B"), [(k - 1) * 0.86, 0.3, 0], 1, [Math.PI / 2, 0, 0]), 0.1));
  wall.add(edge(p(new THREE.TorusGeometry(0.42, 0.2, 10, 20), ink("#2B2F45"), [-0.43, 0.68, 0], 1, [Math.PI / 2, 0, 0]), 0.1), edge(p(new THREE.TorusGeometry(0.42, 0.2, 10, 20), ink("#2B2F45"), [0.43, 0.68, 0], 1, [Math.PI / 2, 0, 0]), 0.1));
  wall.position.z = 0.6;
  wall.visible = false;
  root.add(wall);
  const light = p(new THREE.PlaneGeometry(4.4, 4.4), shine("#FFF27A", { transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, map: painted(64, 64, (c, w) => {
    const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    g.addColorStop(0, "#FFFFFF");
    g.addColorStop(1, "#00000000");
    c.fillStyle = g;
    c.fillRect(0, 0, w, w);
  }) }), [0, 3.5, -0.1]);
  root.add(light);
  let [shut, won, gone] = [false, false, false];
  return {
    root,
    /** Wrong: the tires drop in and the sign goes grey. */
    close: () => {
      shut = true;
      wall.visible = true;
    },
    right: () => void (won = true),
    /** Answered: the whole arch lifts out of the way, so nobody drives through a bar. A ramp stays to be driven up. */
    away: () => void (gone = !ramp),
    /** For a grown-up who asked to see the answer: `shown` is 1 on the right lane and -1 on the others, which go grey. */
    pose: (dt: number, t: number, shown: -1 | 0 | 1) => {
      board.position.y = 3.5 + Math.sin(t * 2 + i) * 0.06;
      if (gone) root.position.y = Math.min(16, root.position.y + dt * 24);
      board.scale.setScalar(won ? 1 + Math.sin(t * 14) * 0.08 : shown > 0 ? 1.22 + Math.sin(t * 6) * 0.1 : 1);
      wall.position.y += ((shut ? 0 : 3) - wall.position.y) * Math.min(1, dt * 12);
      (board.material as THREE.MeshBasicMaterial).color.set(shut || shown < 0 ? "#6E7388" : WHITE);
      (light.material as THREE.MeshBasicMaterial).opacity = shown > 0 || won ? 0.75 + Math.sin(t * 7) * 0.2 : 0;
    },
  };
}

/** A token to drive into: a number or a word on a badge. */
export function token(text: string) {
  const wide = wideOf(text);
  const mesh = p(new THREE.PlaneGeometry(1.7 * wide, 1.7), flat("#FFFFFF", { map: label(text, "#7A3FF2", wide, wide === 1 ? "hex" : "board"), transparent: true, depthWrite: false }), [0, 1.5, 0]);
  return mesh;
}

/* Things on the road */

const BOLT = (() => {
  const s = new THREE.Shape();
  ([[0.12, 0.6], [-0.3, -0.06], [-0.04, -0.06], [-0.16, -0.6], [0.3, 0.1], [0.03, 0.1]] as const).forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: false });
  g.translate(0, 0, -0.08);
  return g;
})();
/** A bolt of lightning to grab. */
export const bolt = () => edge(p(BOLT, flat("#FFD23F"), [0, 0.95, 0], 1.05), 0.12);
export function cone() {
  const c = edge(p(CONE, ink("#FF7A1F"), [0, 0.62, 0], [0.42, 0.6, 0.42]), 0.08);
  c.add(p(TUBE, flat("#FFFFFF"), [0, 0.05, 0], [0.62, 0.22, 0.62]), p(brick(1.9, 0.14, 1.9, 0.04), ink("#FF7A1F"), [0, -0.95, 0]));
  return c;
}
/** A strip that shoots you forward. */
export function pad() {
  const tex = painted(128, 256, (c, w, h) => {
    c.fillStyle = "#12C7B2";
    c.fillRect(0, 0, w, h);
    c.strokeStyle = "#FFFFFF";
    c.lineWidth = 18;
    for (let y = 40; y < h + 40; y += 70) {
      c.beginPath();
      c.moveTo(14, y);
      c.lineTo(w / 2, y - 44);
      c.lineTo(w - 14, y);
      c.stroke();
    }
  });
  return p(new THREE.PlaneGeometry(2.3, 5), flat("#FFFFFF", { map: tex }), [0, 0.03, 0], 1, [-Math.PI / 2, 0, 0]);
}
/** A low ramp across the whole road: everybody gets air. */
export function hump() {
  const g = edge(p(brick(8.6, 0.2, 3.4, 0.05), ink("#FFD23F"), [0, 0.42, 0], 1, [0.26, 0, 0]), 0.02);
  for (const x of [-2.7, 0, 2.7]) g.add(p(brick(0.5, 0.02, 3, 0.005), flat("#E5383B"), [x, 0.11, 0]));
  return g;
}
/** The pit: a roof over the road, a fuel pump and a light that turns green. */
export function pit() {
  const root = new THREE.Group();
  for (const x of [-4.7, 4.7]) root.add(edge(p(TUBE, ink("#F4F5FA"), [x, 2.3, 0], [0.16, 4.6, 0.16]), 0.1));
  root.add(edge(p(brick(10.2, 0.7, 3.4, 0.12), ink("#E5383B"), [0, 4.85, 0]), 0.03), p(new THREE.PlaneGeometry(3.6, 0.62), flat("#FFFFFF", { map: painted(512, 88, (c, w, h) => {
    c.fillStyle = "#E5383B";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#FFFFFF";
    c.font = `700 74px ${popFont()}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("PIT STOP", w / 2, h / 2 + 6);
  }) }), [0, 4.85, 1.72]));
  const pump = edge(p(brick(0.9, 1.7, 0.7, 0.14), ink("#FFD23F"), [-5.9, 0.85, -0.6]), 0.06);
  const lamp = p(BALL, flat("#E5383B"), [5.5, 3.4, 1.4], 0.42);
  root.add(pump, edge(p(brick(0.7, 1.5, 0.5, 0.1), ink("#2B2F45"), [5.5, 3.1, 1.2]), 0.06), lamp);
  return { root, green: () => void (lamp.material as THREE.MeshBasicMaterial).color.set("#3BE07A") };
}
/** Water across the road, after the ramps. */
export const river = () => p(new THREE.PlaneGeometry(60, 15, 12, 3), flat("#3FB4FF"), [0, 0.04, 0], 1, [-Math.PI / 2, 0, 0]);
/** Start and finish: a checkered banner over the road. */
export function banner(text: string) {
  const root = new THREE.Group();
  const tex = painted(1024, 160, (c, w, h) => {
    for (let x = 0; x < w; x += 40) for (let y = 0; y < h; y += 40) {
      c.fillStyle = (x / 40 + y / 40) % 2 ? "#FFFFFF" : LINE;
      c.fillRect(x, y, 40, 40);
    }
    c.fillStyle = "#E5383B";
    c.fillRect(w / 2 - 210, 22, 420, h - 44);
    c.fillStyle = "#FFFFFF";
    c.font = `700 100px ${popFont()}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(text, w / 2, h / 2 + 8);
  });
  for (const x of [-5.1, 5.1]) root.add(edge(p(TUBE, ink("#F4F5FA"), [x, 2.8, 0], [0.2, 5.6, 0.2]), 0.1));
  root.add(p(new THREE.PlaneGeometry(10.4, 1.6), flat("#FFFFFF", { map: tex, side: THREE.DoubleSide }), [0, 5.2, 0]));
  const line = p(new THREE.PlaneGeometry(9.4, 1.6), flat("#FFFFFF", { map: painted(256, 44, (c, w, h) => {
    for (let x = 0; x < w; x += 22) for (let y = 0; y < h; y += 22) {
      c.fillStyle = (x / 22 + y / 22) % 2 ? "#FFFFFF" : LINE;
      c.fillRect(x, y, 22, 22);
    }
  }) }), [0, 0.035, 0], 1, [-Math.PI / 2, 0, 0]);
  root.add(line);
  return root;
}

/* The three worlds */

const LOOKS: Record<CupId, { sky: [string, string, string]; fog: string; ground: string; road: string; rim: [string, string]; sun: string; light: string; dim: number }> = {
  sun: { sky: ["#2E9BFF", "#8FD3FF", "#FFE9B0"], fog: "#CFEBFF", ground: "#F5D58A", road: "#4B5068", rim: ["#E5383B", "#FFFFFF"], sun: "#FFF3B0", light: "#FFFFFF", dim: 1 },
  jungle: { sky: ["#1E8F6A", "#7FD8A4", "#E6F7B0"], fog: "#BFE8C0", ground: "#3FA34D", road: "#6B4A33", rim: ["#FFD23F", "#2B2F45"], sun: "#FFFBD0", light: "#F4FFE0", dim: 0.95 },
  night: { sky: ["#0B1030", "#2A1E6B", "#FF5FA2"], fog: "#2A1E6B", ground: "#1A1F45", road: "#232845", rim: ["#12E7D2", "#FF3FA4"], sun: "#F4F5FA", light: "#B8C4FF", dim: 0.72 },
};
/** Sky, ground, road and everything beside it, for a road this long. Returns what has to follow the camera. */
export function world(scene: THREE.Scene, cup: CupId, length: number) {
  const k = LOOKS[cup];
  scene.background = painted(8, 256, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, k.sky[0]);
    g.addColorStop(0.55, k.sky[1]);
    g.addColorStop(0.8, k.sky[2]);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  });
  scene.fog = new THREE.Fog(k.fog, 90, 250);
  scene.add(new THREE.HemisphereLight(k.light, k.ground, 1.5 * k.dim));
  const sunLight = new THREE.DirectionalLight("#FFFFFF", 2.1 * k.dim);
  sunLight.position.set(-6, 10, 4);
  scene.add(sunLight);
  const long = length + 520;
  const mid = -length / 2;
  // Cut into strips, or it can't bend: a flat sheet only tilts.
  const strips = Math.ceil(long / 5);
  scene.add(p(new THREE.PlaneGeometry(560, long, 28, strips), ink(k.ground), [0, -0.08, mid], 1, [-Math.PI / 2, 0, 0]));
  // The road: dashes between the lanes and bold stripes down both sides.
  const road = painted(512, 256, (c, w, h) => {
    c.fillStyle = k.road;
    c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 64) {
      c.fillStyle = k.rim[0];
      c.fillRect(0, y, 40, 32);
      c.fillRect(w - 40, y, 40, 32);
      c.fillStyle = k.rim[1];
      c.fillRect(0, y + 32, 40, 32);
      c.fillRect(w - 40, y + 32, 40, 32);
    }
    c.fillStyle = "#FFFFFFD0";
    for (const x of [w / 2 - 72, w / 2 + 72]) c.fillRect(x - 5, 0, 10, h / 2);
  });
  road.wrapT = THREE.RepeatWrapping;
  road.repeat.set(1, long / 9);
  scene.add(p(new THREE.PlaneGeometry(9.6, long, 1, strips), flat("#FFFFFF", { map: road }), [0, 0, mid], 1, [-Math.PI / 2, 0, 0]));

  // Beside the road, all the way along.
  const trunk = many(TUBE, ink("#FFFFFF"), false), leaf = many(CONE, ink("#FFFFFF"), false), blob = many(BALL, ink("#FFFFFF"), false), box = many(brick(1, 1, 1, 0.04), ink("#FFFFFF"), false), lit = many(new THREE.PlaneGeometry(1, 1), shine("#FFFFFF"), false);
  for (let i = 0; i < long / 13; i++) {
    const z = 60 - i * 13;
    for (const side of [-1, 1]) {
      const r = rnd(i, side + 2), r2 = rnd(i, side + 7);
      const x = side * (8 + r * 9);
      if (cup === "sun") {
        if (r2 < 0.55) {
          const tall = 4.5 + r * 3;
          trunk.add([x, tall / 2, z], [0.22, tall, 0.22], "#A9713D", [0, 0, side * 0.12]);
          for (let n = 0; n < 5; n++) leaf.add([x + Math.cos(n * 1.26) * 1.1 + side * 0.5, tall + 0.1, z + Math.sin(n * 1.26) * 1.1], [0.5, 1.5, 0.5], n % 2 ? "#2FB45A" : "#3FCB6B", [Math.sin(n * 1.26) * 1.25, 0, -Math.cos(n * 1.26) * 1.25]);
        } else if (r2 < 0.75) {
          trunk.add([x, 1.2, z], [0.08, 2.4, 0.08], "#F4F5FA");
          leaf.add([x, 2.7, z], [1.9, 0.5, 1.9], ["#E5383B", "#2E9BFF", "#FFD23F"][i % 3]);
        } else blob.add([x + side * 6, 0.2, z], [2.4 + r * 3, 0.9 + r, 2 + r * 2], "#F0C56E");
      } else if (cup === "jungle") {
        const tall = 6 + r * 6;
        trunk.add([x, tall / 2, z], [0.5 + r * 0.4, tall, 0.5 + r * 0.4], "#6B4226");
        blob.add([x, tall, z], [3 + r * 2, 2.2 + r, 3 + r * 2], ["#1F8F4A", "#2FAE5C", "#188043"][i % 3]);
        blob.add([x + side * 2.2, tall - 1.2, z + 1], 1.9 + r, "#2FAE5C");
        if (r2 < 0.5) blob.add([side * (6.2 + r2 * 2), 0.5, z + 5], [1.3, 0.9, 1.3], "#37C266");
        if (r2 > 0.7) leaf.add([side * 6.6, 1.1, z + 3], [0.5, 1.1, 0.5], "#FF5FA2", [Math.PI, 0, 0]);
      } else {
        const tall = 8 + r * 16, wide = 4 + r2 * 3;
        box.add([x + side * 3, tall / 2, z], [wide, tall, wide], ["#1E2455", "#2A2F6B", "#181C44"][i % 3]);
        const neon = ["#12E7D2", "#FF3FA4", "#FFD23F", "#7A5CFF"][i % 4];
        for (let n = 0; n < Math.floor(tall / 2.2); n++) if (rnd(i * 7 + n, side) < 0.7) lit.add([x + side * 3 - side * (wide / 2 + 0.02), 1.6 + n * 2.2, z + (rnd(n, i) - 0.5) * wide * 0.6], [0.8, 0.9, 1], n % 3 ? "#FFE9A0" : neon, [0, -side * (Math.PI / 2), 0]);
        if (i % 2 === 0) {
          trunk.add([side * 5.9, 2.4, z], [0.09, 4.8, 0.09], "#3A3F6B");
          lit.add([side * 5.4, 4.7, z], [1.1, 0.24, 1], neon, [-Math.PI / 2, 0, 0]);
        }
      }
    }
  }
  scene.add(trunk.done(), leaf.done(), blob.done(), box.done(), lit.done());

  // Far away: it moves with the camera and doesn't bend.
  const far = new THREE.Group();
  const sun = p(new THREE.CircleGeometry(cup === "night" ? 9 : 16, 40), shine(k.sun, { fog: false }), [cup === "night" ? 38 : -46, cup === "night" ? 64 : 50, -240]);
  far.add(sun);
  const hills = many(BALL, flat("#FFFFFF", { fog: false }), false);
  const tint = { sun: ["#6FC3FF", "#55B0F5"], jungle: ["#5DBB84", "#46A873"], night: ["#1B1F52", "#242A66"] }[cup];
  for (let i = 0; i < 16; i++) hills.add([-240 + i * 32 + rnd(i, 3) * 14, -4, -232 - (i % 2) * 6], [30 + rnd(i, 5) * 22, 14 + rnd(i, 9) * 22, 6], tint[i % 2]);
  far.add(hills.done());
  if (cup === "night") {
    const stars = many(new THREE.PlaneGeometry(1, 1), shine("#FFFFFF", { fog: false }), false);
    for (let i = 0; i < 90; i++) stars.add([(rnd(i, 1) - 0.5) * 420, 22 + rnd(i, 2) * 90, -236], 0.4 + rnd(i, 4) * 0.7, i % 5 ? "#FFFFFF" : "#FFD9F0");
    far.add(stars.done());
  }
  far.traverse((o) => void (o.userData.still = true));
  scene.add(far);
  return { far, colors: [k.rim[0], k.rim[1], "#FFD23F", "#FFFFFF"] };
}
