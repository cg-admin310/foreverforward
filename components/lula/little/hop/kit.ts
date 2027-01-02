// What Hop Squad's pictures are made with: a renderer with soft light and
// shadows, shiny toy paint, numbers drawn onto things, and little bits that fly.

import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";

export interface Studio {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  /** How much farther back the camera sits on a narrow screen. */
  back: (wide?: number) => number;
  /** A card is covering the picture: draw a few times a second, and leave the computer free to listen. */
  rest: (on: boolean) => void;
  stop: () => void;
}

// How hard the picture is to draw, best first. `sharp` is the most pixels per
// screen dot, `px` the most pixels in all (millions). Measured on a laptop with
// built-in graphics: pixels cost the most, then smooth edges, then the glow.
// Shadows are cheap, and they show where a jump will land, so they go last.
const DRAW = [
  { sharp: 1.75, px: 2.6, glow: true, smooth: true, shade: true },
  { sharp: 1.5, px: 2, glow: false, smooth: true, shade: true },
  { sharp: 1.5, px: 1.5, glow: false, smooth: false, shade: true },
  { sharp: 1.25, px: 1, glow: false, smooth: false, shade: true },
  { sharp: 1, px: 0.7, glow: false, smooth: false, shade: true },
  { sharp: 1, px: 0.5, glow: false, smooth: false, shade: false },
  { sharp: 0.75, px: 0.36, glow: false, smooth: false, shade: false },
];
/** Graphics built into a laptop, a Chromebook or a phone. They start lower and never see the slow part. */
const WEAK = /intel|mali|adreno|powervr|videocore|swiftshader|llvmpipe|softpipe|basic render/i;
const KEPT = "lula:draw";
/** A picture this slow is a missed one, on a screen that shows 60 a second and on one that shows 30. */
const [LATE, LATE_30] = [0.0217, 0.045];

/** Starts drawing. `frame` runs before every picture. It starts at what this computer can draw, and steps down within a second if that's still too much. */
export function studio(canvas: HTMLCanvasElement, frame: (dt: number, t: number) => void): Studio {
  // Smooth edges come from the glow's own picture, so they can be dropped. Built into the canvas, they can't, and they halve a laptop's speed.
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  // Colors stay the colors they were painted: this one doesn't fade bright paint toward white.
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 0.86;
  const scene = new THREE.Scene();
  const room = new THREE.PMREMGenerator(renderer);
  scene.environment = room.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.38;
  room.dispose();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.5, 300);

  let tier = 0;
  try {
    // Where the last level ended up, or a first guess from the graphics chip.
    const kept = sessionStorage.getItem(KEPT);
    const gl = renderer.getContext();
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const chip = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "");
    tier = kept !== null ? Number(kept) : WEAK.test(chip) ? 3 : matchMedia("(pointer: coarse)").matches ? 1 : 0;
  } catch {}
  tier = Math.min(DRAW.length - 1, Math.max(0, Math.round(tier) || 0));
  renderer.shadowMap.enabled = DRAW[tier].shade;

  // Bright things glow: stars, lava, lamps. The picture is drawn once, then the glow is added on top.
  let fancy: EffectComposer | null = null;
  let bloom: UnrealBloomPass | null = null;
  let [raf, last, t, w, h] = [0, performance.now(), 0, 0, 0];
  const set = () => {
    const d = DRAW[tier];
    try {
      if (!d.smooth && fancy) {
        fancy.passes.forEach((p) => p.dispose());
        fancy.dispose();
        fancy = bloom = null;
      } else if (d.smooth && !fancy) {
        fancy = new EffectComposer(renderer, new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: 4 }));
        fancy.addPass(new RenderPass(scene, camera));
        // Only things that give off light glow. White paint in the sun doesn't.
        if (d.glow) fancy.addPass((bloom = new UnrealBloomPass(new THREE.Vector2(2, 2), 0.2, 0.42, 1.12)));
        fancy.addPass(new OutputPass());
      } else if (!d.glow && fancy && bloom) {
        fancy.removePass(bloom);
        bloom.dispose();
        bloom = null;
      }
    } catch {
      fancy = bloom = null;
    }
    if (!d.shade && renderer.shadowMap.enabled) {
      renderer.shadowMap.enabled = false;
      scene.traverse((o) => {
        const l = o as THREE.DirectionalLight;
        if (l.isDirectionalLight) l.castShadow = false;
      });
    }
    // Measure again, so the new sharpness takes.
    [w, h] = [0, 0];
    canvas.dataset.draw = String(tier);
    try {
      sessionStorage.setItem(KEPT, String(tier));
    } catch {}
  };
  set();

  // Watching for slow pictures: the middle one of each stretch, so one hiccup doesn't count.
  const times: number[] = [];
  let [sum, wait, quick, check, checked, thirty, resting, skip] = [0, 0.8, 0, 0, false, false, false, 0];
  const watch = (real: number) => {
    if ((wait -= real) > 0) return;
    times.push(real);
    if ((sum += real) < 0.7 || times.length < 6) return;
    const mid = times.sort((a, b) => a - b)[times.length >> 1];
    const late = thirty ? LATE_30 : LATE;
    [times.length, sum] = [0, 0];
    if (mid <= late || tier >= DRAW.length - 1) return;
    // Some screens and battery savers only show 30 a second. Skip drawing for a moment to see which this is, so we don't blur the picture for nothing.
    if (!thirty && !checked && quick < 4 && mid < LATE_30) return void ([checked, check, quick] = [true, 8, 0]);
    tier = Math.min(DRAW.length - 1, tier + (mid > late * 2.2 ? 2 : 1));
    set();
    wait = 0.45;
  };
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    const real = (now - last) / 1000;
    const dt = Math.min(0.05, real);
    last = now;
    t += dt;
    const [cw, ch] = [canvas.clientWidth, canvas.clientHeight];
    if (cw !== w || ch !== h) {
      [w, h] = [cw, ch];
      const sharp = Math.max(0.5, Math.min(devicePixelRatio || 1, DRAW[tier].sharp, Math.sqrt((DRAW[tier].px * 1e6) / Math.max(1, w * h))));
      renderer.setPixelRatio(sharp);
      renderer.setSize(w, h, false);
      fancy?.setPixelRatio(sharp);
      fancy?.setSize(w, h);
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
    }
    frame(dt, t);
    if (real < 0.021) quick++;
    if (check > 0) {
      // Nothing is drawn, so this is how fast the screen itself goes.
      if (!--check) [thirty, wait] = [quick < 2, 0.2];
      return;
    }
    if (resting && ++skip % 4) return;
    if (fancy) fancy.render(dt);
    else renderer.render(scene, camera);
    // They looked away, or a card is up: not a slow picture.
    if (real > 0.25 || resting) [times.length, sum, wait] = [0, 0, 0.3];
    else watch(real);
  };
  raf = requestAnimationFrame(loop);
  return {
    scene,
    camera,
    renderer,
    back: (wide = 1.3) => Math.max(1, wide / camera.aspect),
    rest: (on) => void (resting = on),
    stop: () => {
      cancelAnimationFrame(raf);
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        for (const x of [m.material].flat()) {
          (x as THREE.MeshStandardMaterial | undefined)?.map?.dispose();
          x?.dispose();
        }
      });
      scene.environment?.dispose();
      (scene.background as THREE.Texture | null)?.dispose?.();
      fancy?.passes.forEach((p) => p.dispose());
      fancy?.dispose();
      renderer.dispose();
    },
  };
}

/** Shiny, like a vinyl toy. */
export const toy = (color: string, more: THREE.MeshPhysicalMaterialParameters = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, clearcoat: 0.65, clearcoatRoughness: 0.28, ...more });
/** Soft, like clay or grass. */
export const clay = (color: string, more: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...more });
/** Lit from inside. */
export const glow = (color: string, power = 1.6) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: power, roughness: 0.4 });

const SPHERE = new THREE.SphereGeometry(1, 40, 28);
/** A mesh that casts a shadow. `size` is one number or three. */
export function part(geometry: THREE.BufferGeometry, material: THREE.Material, at: [number, number, number] = [0, 0, 0], size: number | [number, number, number] = 1, turn: [number, number, number] = [0, 0, 0]) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(...at);
  if (typeof size === "number") m.scale.setScalar(size);
  else m.scale.set(...size);
  m.rotation.set(...turn);
  m.castShadow = true;
  return m;
}
export const ball = (material: THREE.Material, at: [number, number, number], size: number | [number, number, number], turn?: [number, number, number]) => part(SPHERE, material, at, size, turn);
/** A box with soft corners. */
export const brick = (w: number, h: number, d: number, round = 0.12) => new RoundedBoxGeometry(w, h, d, 5, Math.min(round, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));

/** The same "random" number every time, so a level always looks the same. */
export const rnd = (i: number, k = 1) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

let font = "";
/** The rounded letters the rest of the page uses. */
export function popFont() {
  if (font) return font;
  const probe = document.createElement("span");
  probe.style.fontFamily = "var(--font-pop), sans-serif";
  (document.querySelector(".little") ?? document.body).appendChild(probe);
  font = getComputedStyle(probe).fontFamily || "sans-serif";
  probe.remove();
  return font;
}
/** A picture drawn with `draw`, ready to put on a shape. */
export function painted(w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void) {
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [w, h];
  draw(canvas.getContext("2d")!, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
/** A number or a word on a colored tile. Long ones get smaller letters. `wide` is how many times wider than tall. */
export function numberTile(text: string, back: string, ink = "#FFFFFF", wide = 1) {
  return painted(256 * wide, 256, (c, w, h) => {
    c.fillStyle = back;
    c.fillRect(0, 0, w, h);
    const shine = c.createLinearGradient(0, 0, 0, h);
    shine.addColorStop(0, "#FFFFFF40");
    shine.addColorStop(0.5, "#FFFFFF00");
    shine.addColorStop(1, "#00000030");
    c.fillStyle = shine;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = "#FFFFFF55";
    c.lineWidth = 14;
    c.beginPath();
    c.roundRect(20, 20, w - 40, h - 40, 34);
    c.stroke();
    let size = /\d/.test(text) ? (text.length > 2 ? 104 : text.length > 1 ? 136 : 164) : 132;
    c.font = `700 ${size}px ${popFont()}`;
    while (size > 48 && c.measureText(text).width > w - 76) c.font = `700 ${(size -= 6)}px ${popFont()}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.lineJoin = "round";
    c.lineWidth = 18;
    c.strokeStyle = "#0F1E4566";
    c.strokeText(text, w / 2, h / 2 + 10);
    c.fillStyle = ink;
    c.fillText(text, w / 2, h / 2 + 8);
  });
}
/** A soft round light to stick behind things. */
export function halo(color: string, size: number) {
  const tex = painted(128, 128, (c, w) => {
    const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    g.addColorStop(0, color);
    g.addColorStop(0.35, color + "88");
    g.addColorStop(1, color + "00");
    c.fillStyle = g;
    c.fillRect(0, 0, w, w);
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  s.scale.setScalar(size);
  return s;
}

/** Lots of one shape, drawn in one go. Add spots, then `done()`. */
export function many(geometry: THREE.BufferGeometry, material: THREE.Material, shadow = true) {
  const spots: { at: [number, number, number]; size: [number, number, number]; turn: [number, number, number]; color?: string }[] = [];
  return {
    add: (at: [number, number, number], size: number | [number, number, number] = 1, color?: string, turn: [number, number, number] = [0, 0, 0]) => void spots.push({ at, size: typeof size === "number" ? [size, size, size] : size, turn, color }),
    done: () => {
      const mesh = new THREE.InstancedMesh(geometry, material, Math.max(1, spots.length));
      const o = new THREE.Object3D();
      const c = new THREE.Color();
      spots.forEach((s, i) => {
        o.position.set(...s.at);
        o.scale.set(...s.size);
        o.rotation.set(...s.turn);
        o.updateMatrix();
        mesh.setMatrixAt(i, o.matrix);
        mesh.setColorAt(i, c.set(s.color ?? "#FFFFFF"));
      });
      mesh.count = spots.length;
      mesh.castShadow = shadow;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      return mesh;
    },
  };
}

/** Dust, sparks and confetti. One pool for all of it. */
export function bits(scene: THREE.Scene, most = 160) {
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ toneMapped: false }), most);
  mesh.frustumCulled = false;
  mesh.count = most;
  const live = Array.from({ length: most }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, all: 1, size: 0, pull: 0 }));
  const o = new THREE.Object3D();
  const c = new THREE.Color();
  let next = 0;
  o.scale.setScalar(0);
  o.updateMatrix();
  for (let i = 0; i < most; i++) {
    mesh.setMatrixAt(i, o.matrix);
    mesh.setColorAt(i, c.set("#FFFFFF"));
  }
  scene.add(mesh);
  return {
    /** `pull` is how hard they fall. Less than 0 and they float up. */
    burst: (n: number, at: [number, number, number], colors: string[], o2: { speed?: number; up?: number; pull?: number; size?: number; life?: number; flat?: boolean } = {}) => {
      for (let k = 0; k < n; k++) {
        const p = live[(next = (next + 1) % most)];
        const a = Math.random() * Math.PI * 2, s = (o2.speed ?? 3) * (0.4 + Math.random() * 0.6);
        [p.x, p.y, p.z] = at;
        [p.vx, p.vy, p.vz] = [Math.cos(a) * s, (o2.up ?? 2) + (o2.flat ? 0 : Math.sin(a) * s * 0.6) + Math.random() * 1.5, (Math.random() - 0.5) * s * 0.8];
        p.life = p.all = (o2.life ?? 0.7) * (0.6 + Math.random() * 0.6);
        p.size = (o2.size ?? 0.09) * (0.6 + Math.random() * 0.7);
        p.pull = o2.pull ?? 9;
        mesh.setColorAt(next, c.set(colors[k % colors.length]));
      }
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    },
    step: (dt: number) => {
      live.forEach((p, i) => {
        if (p.life <= 0) return;
        p.life -= dt;
        p.vy -= p.pull * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        o.position.set(p.x, p.y, p.z);
        o.scale.setScalar(p.life <= 0 ? 0 : p.size * Math.min(1, (p.life / p.all) * 2.2));
        o.updateMatrix();
        mesh.setMatrixAt(i, o.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
export type Bits = ReturnType<typeof bits>;

/** Moves `now` toward `to`, fast at first. */
export const ease = (now: number, to: number, speed: number, dt: number) => now + (to - now) * Math.min(1, speed * dt);
