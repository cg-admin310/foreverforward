// Clouds, air, drifting sparks and the space behind the planet.

import * as THREE from "three";
import { rng } from "@/lib/lula/math";
import { CLOUDS, SHARED, SHELL, type Glow } from "./shade";

const UP = new THREE.Vector3(0, 1, 0);
const EYE = "uniform mat4 uInv; varying vec3 vAt; varying vec3 vN; varying vec3 vEye;";

/** Where each cloud is, in xyz, and how wide it is, in w. */
export const SPOTS = (() => {
  const r = rng(17);
  return Array.from({ length: CLOUDS }, (_, i) => {
    const y = [-0.35, 0.5, 0.12, 0.76, -0.1, 0.34, -0.62, 0.2, -0.22][i];
    const a = i * 2.1 + r();
    const s = Math.sqrt(1 - y * y);
    return new THREE.Vector4(Math.cos(a) * s, y, Math.sin(a) * s, 0.12 + r() * 0.09);
  });
})();
/** Each cloud lies flat over the ground under it. */
export const cloudPlaces = () =>
  SPOTS.map((s, i) => {
    const d = new THREE.Vector3(s.x, s.y, s.z);
    const q = new THREE.Quaternion().setFromUnitVectors(UP, d).multiply(new THREE.Quaternion().setFromAxisAngle(UP, i * 1.9));
    return new THREE.Matrix4().compose(d.multiplyScalar(SHELL), q, new THREE.Vector3(s.w * 1.4, s.w * 0.95, s.w * 1.15));
  });
/** Real clouds have no skin. This walks through each one and adds up how thick it is and how much sun gets in. */
export const cloudMaterial = (u: Glow, fine: boolean) =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    premultipliedAlpha: true,
    defines: { STEPS: fine ? 20 : 14 },
    uniforms: u as never,
    vertexShader: /* glsl */ `${SHARED}
uniform mat4 uInv; varying vec3 vQ; varying vec3 vFrom; varying vec3 vLit; varying vec3 vSeed; varying float vDay; varying vec4 vTint;
void main() {
#ifdef USE_INSTANCING_COLOR
  vTint = vec4(instanceColor, 1.0);
#else
  vTint = vec4(1.0, 1.0, 1.0, smoothstep(0.3, 0.6, uLife));
#endif
  // Inside its own cloud, every cloud is a ball one unit across.
  mat4 into = inverse(modelMatrix * instanceMatrix);
  vQ = position;
  vFrom = (into * vec4(cameraPosition, 1.0)).xyz;
  vec3 sun = normalize((inverse(uInv) * vec4(uSun, 0.0)).xyz);
  vLit = normalize(mat3(into) * sun);
  vSeed = instanceMatrix[3].xyz * 7.0;
  vDay = smoothstep(-0.4, 0.5, dot(normalize((modelMatrix * vec4(instanceMatrix[3].xyz, 0.0)).xyz), sun));
  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
}`,
    fragmentShader: /* glsl */ `${SHARED}
varying vec3 vQ; varying vec3 vFrom; varying vec3 vLit; varying vec3 vSeed; varying float vDay; varying vec4 vTint;
float thick(vec3 q) {
  vec3 p = q * 2.1 + vSeed + vec3(uTime * 0.02, 0.0, 0.0);
  float big = nz(p * 1.15).w;
  float puff = 1.0 - abs(nz(p * 2.3 + 4.0).w * 2.0 - 1.0);
  float wisp = nz(p * 5.0 + uTime * 0.05).w;
  float d = 0.62 - length(q * vec3(1.0, 1.05, 1.0)) + (big - 0.35) * 0.6 + (puff - 0.5) * 0.42 - wisp * 0.12;
  // Flat underneath.
  return smoothstep(0.0, 0.2, d) * smoothstep(-0.56, -0.3, q.y);
}
void main() {
  vec3 dir = normalize(vQ - vFrom);
  float b = dot(vQ, dir);
  float far = -2.0 * b;
  if (far <= 0.02) discard;
  float step1 = far / float(STEPS);
  // Every pixel starts at a different depth, so there are no stripes.
  float t = step1 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  float clear = 1.0;
  vec3 sum = vec3(0.0);
  float toSun = max(dot(dir, vLit), 0.0);
  for (int i = 0; i < STEPS; i++) {
    vec3 q = vQ + dir * t;
    float d = thick(q);
    if (d > 0.01) {
      float ahead = thick(q + vLit * 0.24) + 0.7 * thick(q + vLit * 0.5);
      float sun = exp(-ahead * 1.15) * (1.0 - 0.35 * exp(-d * 4.0));
      vec3 c = mix(vec3(0.42, 0.52, 0.82), vec3(0.8, 0.88, 1.0), smoothstep(-0.5, 0.6, q.y)) * (0.5 + 0.26 * vDay);
      c += vec3(1.0, 0.93, 0.82) * sun * (0.18 + 0.82 * vDay) * (0.72 + 1.3 * pow(toSun, 5.0));
      c += vec3(1.0, 0.45, 0.15) * smoothstep(0.1, -0.5, q.y) * 0.12;
      float a = 1.0 - exp(-d * step1 * 7.5);
      sum += c * a * clear;
      clear *= 1.0 - a;
      if (clear < 0.03) break;
    }
    t += step1;
  }
  float a = (1.0 - clear) * vTint.a;
  if (a < 0.01) discard;
  gl_FragColor = vec4(sum * vTint.rgb * vTint.a, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  });

/** The thin blue line around the world. Orange where the sun is going down. */
export const airMaterial = (u: Glow) =>
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: u as never,
    vertexShader: `${EYE} void main() { vAt = position; vN = normalize(position); vEye = (uInv * vec4(cameraPosition, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `${EYE} uniform vec3 uSun; uniform float uLife; uniform float uHdr;
void main() {
  vec3 n = normalize(vN), v = normalize(vEye - vAt);
  // Bright right at the planet's edge, gone at the edge of the shell.
  float a = pow(smoothstep(0.0, 0.66, dot(-n, v)), 4.0);
  float s = dot(n, uSun);
  float day = smoothstep(-0.55, 0.5, s);
  vec3 c = mix(vec3(1.0, 0.42, 0.12), vec3(0.3, 0.68, 1.0), smoothstep(-0.45, 0.3, s));
  c += vec3(0.5, 0.6, 0.7) * pow(max(s, 0.0), 4.0) * a;
  gl_FragColor = vec4(c * (0.35 + 0.65 * day) * a * 0.62 * (0.6 + 0.4 * uLife), 1.0);
  // With no finishing pass, light adds up after it has been brightened for the screen. This keeps it as soft.
  if (uHdr < 1.0) gl_FragColor.rgb = pow(gl_FragColor.rgb, vec3(2.0));
  #include <colorspace_fragment>
}`,
  });

/** Where sparks start. Half come out of the seams, half off the land. */
export function sparks(n: number, lights: THREE.Vector3[]) {
  const r = rng(91);
  const [at, seed] = [new Float32Array(n * 3), new Float32Array(n * 4)];
  const d = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const ember = i % 2 === 0;
    d.set(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(ember ? 0.22 : 4);
    if (ember) d.add(lights[(i / 2) % lights.length]);
    d.normalize().toArray(at, i * 3);
    seed.set([r(), r(), r(), ember ? 1 : 0], i * 4);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(at, 3));
  g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 4));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 3);
  return g;
}
/** The graphics chip moves every spark itself, so thousands cost about the same as a few. */
export const sparkMaterial = (u: Glow) =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: u as never,
    vertexShader: /* glsl */ `${SHARED}
attribute vec4 aSeed; uniform float uJoy; uniform float uPx; varying vec3 vC;
void main() {
  float ember = aSeed.w;
  float t = fract(uTime * mix(0.05, 0.12, aSeed.y) + aSeed.x);
  vec3 p = position;
  // Swirls that never bunch up: sideways along the slope of the noise.
  for (int i = 0; i < 2; i++) p = normalize(p + cross(nz(p * 5.0 + vec3(0.0, uTime * 0.06, float(i) * 3.0)).xyz, p) * t * mix(0.09, 0.15, aSeed.z));
  float rise = mix(0.05 + 0.13 * aSeed.z + 0.02 * sin(uTime + aSeed.x * 40.0), 0.02 + 0.42 * t * (0.5 + aSeed.z), ember);
  p *= 1.0 + rise + uJoy * uJoy * (0.08 + 0.3 * aSeed.y);
  float a = smoothstep(0.0, 0.12, t) * (1.0 - smoothstep(0.5, 1.0, t)) * (0.6 + 0.4 * sin(uTime * 3.0 + aSeed.x * 60.0));
  a *= mix(alive(position) * 0.55, 1.0, ember) + uJoy;
  vC = mix(vec3(0.75, 1.0, 0.6), vec3(1.0, 0.55 + 0.3 * aSeed.z, 0.16), ember) * a * mix(0.9, 1.5 * uHdr, ember);
  vec4 e = modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = min(uPx * mix(0.013, 0.021, aSeed.y * aSeed.y) * length(modelMatrix[0].xyz) / -e.z * 2.2, 40.0);
  gl_Position = projectionMatrix * e;
}`,
    fragmentShader: "varying vec3 vC; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; float a = max(0.0, 1.0 - d); gl_FragColor = vec4(vC * (a * a * 0.55 + smoothstep(0.32, 0.1, d)), 1.0);\n#include <colorspace_fragment>\n}",
  });

/** Moons with craters. */
export function moonMaterial(color: string) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.95 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vAt;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvAt = normalize(position);");
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
varying vec3 vAt; uniform mat3 normalMatrix;
vec3 h3(vec3 p) { p = fract(p * vec3(0.1031, 0.103, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
// Slope of the nearest bowl in xyz, and how deep it is in w.
vec4 bowl(vec3 p) {
  vec3 c = floor(p); vec4 o = vec4(0.0);
  for (int i = 0; i < 27; i++) {
    vec3 g = c + vec3(i % 3, (i / 3) % 3, i / 9) - 1.0; vec3 h = h3(g);
    vec3 d = p - g - h; float r = 0.25 + 0.35 * h.x, x = length(d) / r;
    if (x < 1.15) o += vec4(normalize(d) * (x < 0.85 ? x : -2.2 * smoothstep(1.15, 0.9, x)), x < 0.85 ? 1.0 - x : 0.0);
  }
  return o;
}`
      )
      .replace("#include <color_fragment>", "#include <color_fragment>\nvec4 b1 = bowl(vAt * 2.6), b2 = bowl(vAt * 6.0 + 9.0);\ndiffuseColor.rgb *= 1.0 - 0.3 * b1.w - 0.18 * b2.w;")
      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nnormal = normalize(normal - normalMatrix * (b1.xyz * 0.5 + b2.xyz * 0.3));");
  };
  return m;
}

/** Deep space: stars that twinkle, a warm glow below and a blue one above. */
export const SPACE_V = "varying vec3 vD; varying vec2 vS; void main() { vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; vS = p.xy / p.w; }";
export const SPACE_F = /* glsl */ `
varying vec3 vD; varying vec2 vS; uniform float uTime; uniform highp sampler3D uNoise;
vec3 h3(vec3 p) { p = fract(p * vec3(0.1031, 0.103, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
float stars(vec3 d, float n, float few) {
  vec3 p = d * n, c = floor(p), h = h3(c);
  float on = step(few, h.x) * (0.55 + 0.45 * sin(uTime * (0.6 + h.y * 1.6) + h.z * 40.0));
  return on * smoothstep(0.13, 0.0, length(p - c - 0.35 - 0.3 * h.yzx)) * (0.35 + h.y);
}
void main() {
  vec3 d = normalize(vD);
  float cloud = texture(uNoise, d * 0.42).w * 0.6 + texture(uNoise, d * 1.1 + 0.3).w * 0.4;
  vec3 c = vec3(0.0022, 0.0042, 0.019);
  c += vec3(0.008, 0.035, 0.13) * smoothstep(1.6, 0.0, distance(vS, vec2(0.75, 0.95))) * (0.5 + 0.7 * cloud);
  c += vec3(0.003, 0.008, 0.032) * smoothstep(0.35, 0.8, cloud);
  c += vec3(0.85, 0.92, 1.0) * stars(d, 46.0, 0.93) + vec3(1.0, 0.82, 0.55) * stars(d.zxy, 27.0, 0.965) * 1.4;
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
