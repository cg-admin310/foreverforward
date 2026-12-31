// The light on the planet. Noise, bounced light and cloud shadows are worked
// out here once, and the ground, plants, sea and clouds all share them.

import * as THREE from "three";
import { rng } from "@/lib/lula/math";

export interface Glow {
  uTime: { value: number };
  /** How much of the planet is alive: 0 is bare rock, 1 is green all the way round. */
  uLife: { value: number };
  /** Where life starts spreading from. */
  uFrom: { value: THREE.Vector3 };
  /** Which way the sun is, from the planet's own point of view. */
  uSun: { value: THREE.Vector3 };
  /** Turns a place in the world into a place on the planet. */
  uInv: { value: THREE.Matrix4 };
  /** How far the clouds have drifted around, and where they all are. */
  uSpin: { value: number };
  uCover: { value: THREE.Texture | null };
  uNoise: { value: THREE.Data3DTexture };
  /** Land color, and height over the sea. */
  uMap: { value: THREE.Texture | null };
  /** Color bounced off the land close by, and how open the sky is. */
  uGi: { value: THREE.Texture | null };
  /** Light from the seams, spread over the land around them. */
  uGlow: { value: THREE.Texture | null };
  /** Over 1 when there's a finishing pass that can turn it into glow. */
  uHdr: { value: number };
  /** Jumps to 1 when somebody says hi. */
  uJoy: { value: number };
  uPx: { value: number };
  /** 0 is healthy. 1 is as wilted as it gets. */
  uDry: { value: number };
  /** The sea, by the shore and far out. */
  uShallow: { value: THREE.Color };
  uDeep: { value: THREE.Color };
}
export const CLOUDS = 9;
export const SHELL = 1.31;

let noise3: THREE.Data3DTexture | null = null;
/** Smooth noise that repeats, with its slope stored next to it. Slope is what bends the light. */
export function noiseTexture() {
  if (noise3) return noise3;
  const [n, cells] = [32, 8];
  const r = rng(2024);
  const lattice = Float32Array.from({ length: cells ** 3 }, r);
  const at = (x: number, y: number, z: number) => lattice[(x % cells) + (y % cells) * cells + (z % cells) * cells * cells];
  const data = new Uint8Array(n ** 3 * 4);
  const [e, de] = [(t: number) => t * t * t * (t * (t * 6 - 15) + 10), (t: number) => 30 * t * t * (t - 1) * (t - 1)];
  for (let z = 0, o = 0; z < n; z++)
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++, o += 4) {
        const p = [x, y, z].map((v) => ((v + 0.5) / n) * cells);
        const [i, j, k] = p.map(Math.floor);
        const [fx, fy, fz] = [p[0] - i, p[1] - j, p[2] - k];
        const [u, v, w] = [e(fx), e(fy), e(fz)];
        const c = [at(i, j, k), at(i + 1, j, k), at(i, j + 1, k), at(i + 1, j + 1, k), at(i, j, k + 1), at(i + 1, j, k + 1), at(i, j + 1, k + 1), at(i + 1, j + 1, k + 1)];
        const [k1, k2, k3] = [c[1] - c[0], c[2] - c[0], c[4] - c[0]];
        const [k4, k5, k6] = [c[0] - c[1] - c[2] + c[3], c[0] - c[2] - c[4] + c[6], c[0] - c[1] - c[4] + c[5]];
        const k7 = -c[0] + c[1] + c[2] - c[3] + c[4] - c[5] - c[6] + c[7];
        const value = c[0] + k1 * u + k2 * v + k3 * w + k4 * u * v + k5 * v * w + k6 * w * u + k7 * u * v * w;
        const slope = [de(fx) * (k1 + k4 * v + k6 * w + k7 * v * w), de(fy) * (k2 + k5 * w + k4 * u + k7 * w * u), de(fz) * (k3 + k6 * u + k5 * v + k7 * u * v)];
        slope.forEach((s, q) => (data[o + q] = Math.round((s * 0.25 + 0.5) * 255)));
        data[o + 3] = Math.round(value * 255);
      }
  const t = new THREE.Data3DTexture(data, n, n, n);
  t.format = THREE.RGBAFormat;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping;
  t.needsUpdate = true;
  return (noise3 = t);
}

export const glow = (): Glow => ({
  uTime: { value: 0 },
  uLife: { value: 1 },
  uFrom: { value: new THREE.Vector3(0.25, 0.62, 0.74).normalize() },
  uSun: { value: new THREE.Vector3(0.45, 0.7, 0.55) },
  uInv: { value: new THREE.Matrix4() },
  uSpin: { value: 0 },
  uCover: { value: null },
  uNoise: { value: noiseTexture() },
  uMap: { value: null },
  uGi: { value: null },
  uGlow: { value: null },
  uHdr: { value: 1 },
  uJoy: { value: 0 },
  uPx: { value: 800 },
  uDry: { value: 0 },
  uShallow: { value: new THREE.Color() },
  uDeep: { value: new THREE.Color() },
});

/** What every shader here starts with. */
export const SHARED = /* glsl */ `
uniform highp sampler3D uNoise; uniform samplerCube uMap; uniform samplerCube uGi; uniform samplerCube uGlow;
uniform float uTime; uniform float uLife; uniform float uHdr; uniform vec3 uSun; uniform vec3 uFrom; uniform float uSpin; uniform samplerCube uCover; uniform float uDry;
// Green goes to straw when nobody has watered it.
vec3 wilt(vec3 c) { return mix(c, vec3(0.62, 0.46, 0.25) * (0.25 + 1.5 * dot(c, vec3(0.3, 0.55, 0.15))), uDry * 0.8); }
// The slope in xyz, and the noise itself in w.
vec4 nz(vec3 p) { vec4 t = texture(uNoise, p * 0.125); return vec4((t.xyz - 0.5) * 4.0, t.w); }
float alive(vec3 d) {
  float edge = sin(d.x * 9.0 + d.y * 5.0) * 0.07 + sin(d.z * 13.0 - d.x * 4.0) * 0.05;
  return smoothstep(0.0, 0.3, uLife * 2.45 - (1.0 - dot(d, uFrom)) + edge * step(0.01, uLife));
}
// How much cloud is in the way, looking from p along dir.
float cloudy(vec3 p, vec3 dir) {
  float b = dot(p, dir);
  vec3 q = p + dir * (sqrt(max(0.0, b * b - dot(p, p) + ${(SHELL * SHELL).toFixed(4)})) - b);
  float c = cos(uSpin), s = sin(uSpin);
  // The clouds never change shape, so their picture is drawn once and turned.
  return textureLod(uCover, vec3(q.x * c - q.z * s, q.y, q.x * s + q.z * c), 0.0).r * smoothstep(0.3, 0.6, uLife);
}
`;

/* ---------- The bake ---------- */

const LOOK_V = "varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
const LAND_V = "attribute float aSeam; attribute vec3 color; varying vec4 vC; varying float vS; void main() { vC = vec4(color, length(position) - 1.0); vS = aSeam; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
// Looks around each spot: hills block the sky, and color bounces off whatever is close.
const NEAR = /* glsl */ `
varying vec3 vD; uniform samplerCube uMap; uniform samplerCube uSeam;
void main() {
  vec3 d = normalize(vD);
  vec3 t = normalize(cross(d, abs(d.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
  vec3 b = cross(d, t);
  float h = max(0.0, texture(uMap, d).a);
  float shut = 0.0, sum = 0.0, seam = 0.0, near = 0.0;
  vec3 tint = vec3(0.0);
  for (int i = 0; i < 40; i++) {
    float k = (float(i) + 0.5) / 40.0;
    float a = float(i) * 2.39996;
    float r = 0.012 + k * k * 0.3;
    vec3 s = normalize(d + (t * cos(a) + b * sin(a)) * r);
    vec4 m = texture(uMap, s);
    float wall = clamp((max(0.0, m.a) - h) / r * 1.7, 0.0, 1.0);
    shut += wall;
    vec3 c = m.a < 0.0 ? vec3(0.06, 0.4, 0.46) : m.rgb;
    float w = 0.3 + wall;
    tint += c * w;
    sum += w;
    float f = 1.0 - k;
    seam += texture(uSeam, s).r * f;
    near += f;
  }
#ifdef SEAMS
  gl_FragColor = vec4(vec3(seam / near), 1.0);
#else
  gl_FragColor = vec4(tint / sum, clamp(1.0 - 1.5 * shut / 40.0, 0.0, 1.0));
#endif
}`;

type Baked = { map: THREE.Texture; gi: THREE.Texture; glow: THREE.Texture; cover: THREE.Texture };
const baked = new WeakMap<THREE.WebGLRenderer, { land: THREE.BufferGeometry; out: Baked }>();
/** Pictures of the planet from its own middle, looking out. Made once, then only looked up. */
export function bake(gl: THREE.WebGLRenderer, land: THREE.BufferGeometry, clouds: THREE.Vector4[]): Baked {
  const old = baked.get(gl);
  if (old?.land === land) return old.out;
  Object.values(old?.out ?? {}).forEach((t) => t.dispose());
  const eye = (size: number, geo: THREE.BufferGeometry, mat: THREE.ShaderMaterial) => {
    const rt = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
    const scene = new THREE.Scene();
    scene.add(new THREE.Mesh(geo, mat));
    new THREE.CubeCamera(0.1, 4, rt).update(gl, scene);
    mat.dispose();
    return rt.texture;
  };
  const side = { side: THREE.DoubleSide, blending: THREE.NoBlending } as const;
  const map = eye(256, land, new THREE.ShaderMaterial({ ...side, vertexShader: LAND_V, fragmentShader: "varying vec4 vC; void main() { gl_FragColor = vC; }" }));
  const seam = eye(128, land, new THREE.ShaderMaterial({ ...side, vertexShader: LAND_V, fragmentShader: "varying float vS; void main() { gl_FragColor = vec4(vS); }" }));
  const ball = new THREE.SphereGeometry(1, 24, 16);
  const uniforms = { uMap: { value: map }, uSeam: { value: seam } };
  const gi = eye(128, ball, new THREE.ShaderMaterial({ ...side, uniforms, vertexShader: LOOK_V, fragmentShader: NEAR }));
  const soft = eye(64, ball, new THREE.ShaderMaterial({ ...side, uniforms, defines: { SEAMS: 1 }, vertexShader: LOOK_V, fragmentShader: NEAR }));
  const cover = eye(
    64,
    ball,
    new THREE.ShaderMaterial({
      ...side,
      uniforms: { uClouds: { value: clouds } },
      vertexShader: LOOK_V,
      fragmentShader: `varying vec3 vD; uniform vec4 uClouds[${CLOUDS}]; void main() { vec3 q = normalize(vD); float s = 0.0; for (int i = 0; i < ${CLOUDS}; i++) s = max(s, 1.0 - smoothstep(0.35, 1.0, distance(q, uClouds[i].xyz) / (uClouds[i].w * 1.25))); gl_FragColor = vec4(s); }`,
    })
  );
  ball.dispose();
  const out = { map, gi, glow: soft, cover };
  baked.set(gl, { land, out });
  return out;
}
