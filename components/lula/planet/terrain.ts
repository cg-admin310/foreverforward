// The shape of a little planet: hills, a sea, and seams in the ground where the
// light inside gets out. All of it is made here, so there's nothing to download.

import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { rng } from "@/lib/lula/math";
import { ramp, type Land } from "./land";
import { leafTexture, type Shape } from "./plants";
import { SHARED, type Glow } from "./shade";
import { CAUSTICS } from "./water";

const C = (h: string) => new THREE.Color(h);
const [SEABED, ROCK, CLIFF, SNOW, EMBER] = ["#2fb7b0", "#a98f7c", "#7d6a72", "#fffaf0", "#ff9a3d"].map(C);

/** The ground, for a planet one unit across from the middle to the sea. */
export function ground(detail: number, land: Land) {
  const [SAND, GRASS, MEADOW, WOODS] = [land.look.sand, land.look.grass, land.look.meadow, land.look.woods].map(C);
  const base = new THREE.IcosahedronGeometry(1, detail);
  base.deleteAttribute("uv");
  base.deleteAttribute("normal");
  const g = mergeVertices(base, 1e-5);
  base.dispose();
  const p = g.attributes.position;
  const color = new Float32Array(p.count * 3);
  const seam = new Float32Array(p.count);
  const d = new THREE.Vector3();
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    d.fromBufferAttribute(p, i).normalize();
    const h = land.height(d);
    const s = land.seam(d);
    const n = land.noise(d, 6, 2, 3);
    if (h < 0.006) c.copy(SEABED).lerp(SAND, ramp(-0.035, 0.006, h));
    else {
      c.copy(SAND).lerp(GRASS, ramp(0.012, 0.024, h));
      c.lerp(MEADOW, ramp(0.5, 0.66, n) * 0.85).lerp(WOODS, ramp(0.045, 0.1, h) * ramp(0.62, 0.38, n));
      c.lerp(ROCK, ramp(0.14, 0.18, h)).lerp(CLIFF, ramp(0.18, 0.23, h) * 0.6).lerp(SNOW, ramp(0.235, 0.262, h));
    }
    c.lerp(EMBER, Math.min(0.85, s * 1.1)).toArray(color, i * 3);
    seam[i] = s;
    const r = 1 + h - s * 0.028;
    p.setXYZ(i, d.x * r, d.y * r, d.z * r);
  }
  g.setAttribute("color", new THREE.BufferAttribute(color, 3));
  g.setAttribute("aSeam", new THREE.BufferAttribute(seam, 1));
  g.computeVertexNormals();
  return g;
}

/* ---------- What grows ---------- */

/** Bare rock where life hasn't reached, and lit seams everywhere. Up close it has grain, layers and wet sand. */
export function groundMaterial(u: Glow, fine: boolean) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 });
  if (fine) m.defines = { ...m.defines, FINE: 1 };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>\nattribute float aSeam; varying float vSeam; varying float vLife; varying vec3 vAt; varying vec3 vUp;${SHARED}`)
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvSeam = aSeam; vAt = position; vUp = normal; vLife = alive(normalize(position));");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying float vSeam; varying float vLife; varying vec3 vAt; varying vec3 vUp; uniform mat3 normalMatrix;${SHARED}${CAUSTICS}`)
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
vec3 dir = normalize(vAt);
vec3 upward = normalize(vUp);
float high = length(vAt) - 1.0;
vec4 g1 = nz(dir * 17.0), g2 = nz(dir * 43.0 + 7.0);
#ifdef FINE
vec4 g3 = nz(dir * 118.0 + 3.0);
#else
vec4 g3 = vec4(0.0, 0.0, 0.0, 0.5);
#endif
float steep = smoothstep(0.16, 0.42, 1.0 - dot(upward, dir)) * step(0.02, high);
float snow = smoothstep(0.23, 0.255, high + (g2.w - 0.5) * 0.03) * (1.0 - steep * 0.7);
// Layers in the cliffs.
vec3 cliff = mix(vec3(0.31, 0.22, 0.2), vec3(0.6, 0.43, 0.33), smoothstep(0.25, 0.75, nz(vec3(high * 60.0 + g1.w * 3.0, dir.xz * 9.0)).w));
diffuseColor.rgb = mix(diffuseColor.rgb, cliff, steep * 0.4);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.97, 1.0), snow);
diffuseColor.rgb *= 0.5 + 0.34 * g1.w + 0.26 * g2.w * (1.0 - snow) + 0.16 * g3.w;
// Sand goes dark where the water just was.
float wet = smoothstep(0.013, 0.004, high) * step(-0.004, high);
diffuseColor.rgb *= 1.0 - 0.3 * wet;
if (high > 0.012) diffuseColor.rgb = mix(wilt(diffuseColor.rgb), diffuseColor.rgb, snow);
float grey = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15));
diffuseColor.rgb = mix(mix(vec3(0.075, 0.05, 0.11), vec3(0.36, 0.23, 0.27), grey), diffuseColor.rgb, vLife);
// The seams make their own light.
diffuseColor.rgb *= 1.0 - 0.85 * smoothstep(0.05, 0.6, vSeam);`
      )
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(mix(roughnessFactor, 0.62, snow), 0.38, wet);")
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
vec3 grain = g1.xyz * 0.5 + g2.xyz * 0.42 + g3.xyz * 0.34;
grain -= upward * dot(grain, upward);
normal = normalize(normal - normalMatrix * grain * mix(mix(0.2, 0.42, max(steep, 1.0 - vLife)), 0.12, max(snow, step(high, 0.0))));`
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
float beat = 0.86 + 0.14 * sin(uTime * 1.1 + dir.x * 4.0 + dir.y * 3.0);
float flow = 0.55 + 0.9 * nz(dir * 26.0 + vec3(0.0, uTime * 0.16, uTime * 0.1)).w;
totalEmissiveRadiance += (vec3(1.0, 0.2, 0.012) * vSeam * 0.85 + vec3(1.0, 0.47, 0.1) * pow(vSeam, 6.0) * uHdr * 1.25) * beat * flow;`
      )
      .replace(
        "#include <aomap_fragment>",
        `#include <aomap_fragment>
vec4 gi = texture(uGi, dir);
float shade = cloudy(vAt, uSun);
float sunny = smoothstep(-0.1, 0.8, dot(dir, uSun));
reflectedLight.directDiffuse *= 1.0 - 0.6 * shade;
reflectedLight.directSpecular *= 1.0 - 0.8 * shade;
reflectedLight.indirectDiffuse *= mix(0.3, 1.0, gi.a);
// One bounce: sun off the land close by, and the light in the seams.
reflectedLight.indirectDiffuse += diffuseColor.rgb * (gi.rgb * sunny * 0.5 + vec3(1.0, 0.4, 0.1) * texture(uGlow, dir).r * 0.75);
if (high < 0.004) reflectedLight.directDiffuse += diffuseColor.rgb * vec3(0.8, 1.0, 0.95) * caustics(dir) * sunny * (1.0 - 0.7 * shade) * exp(high * 16.0) * smoothstep(0.004, -0.008, high) * 1.7;
// Air between you and the edge of the world.
totalEmissiveRadiance += vec3(0.3, 0.6, 1.0) * pow(1.0 - saturate(dot(geometryNormal, geometryViewDir)), 3.0) * 0.28 * sunny * vLife;`
      );
  };
  return m;
}

/* Plants come up out of the ground as life gets to them, and lean in the wind. */
export const GROW = `
#ifdef USE_INSTANCING
vec3 root = instanceMatrix[3].xyz;
float up = alive(normalize(root));
vec3 transformed = position * (up * (1.0 + 0.18 * sin(min(up, 1.0) * 3.14159)));
transformed.x += sin(uTime * 1.4 + root.x * 9.0 + root.z * 7.0) * position.y * position.y * 0.55;
#else
vec3 root = position;
vec3 transformed = position;
#endif`;
/** Anything that grew here. Light gets through leaves and petals, so they glow when the sun is behind them. */
export function plantMaterial(u: Glow) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, map: leafTexture(), alphaTest: 0.42, alphaToCoverage: true, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>\nvarying vec4 vGi; varying vec3 vNear; uniform mat4 uInv;${SHARED}`)
      // On the far side of the planet, nobody can see it, so it isn't worked out.
      .replace("void main() {", `void main() {\n#ifdef USE_INSTANCING\nif (dot(normalize(instanceMatrix[3].xyz), normalize((uInv * vec4(cameraPosition, 1.0)).xyz)) < -0.14) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }\n#endif`)
      .replace("#include <begin_vertex>", `${GROW}\nvec3 dir = normalize(root);\nvGi = textureLod(uGi, dir, 0.0);\nvNear = vec3(textureLod(uGlow, dir, 0.0).r, cloudy(root, uSun), smoothstep(-0.1, 0.8, dot(dir, uSun)));`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec4 vGi; varying vec3 vNear;${SHARED}`)
      .replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb = wilt(diffuseColor.rgb);")
      // A leaf seen from behind is lit like the ball it's part of.
      .replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\nnormal = normalize(vNormal);")
      .replace(
      "#include <aomap_fragment>",
      `#include <aomap_fragment>
float open = 1.0 - 0.6 * vNear.y;
#if NUM_DIR_LIGHTS > 0
vec3 toSun = directionalLights[0].direction;
float facing = dot(geometryNormal, toSun);
float behind = pow(saturate(dot(geometryViewDir, -normalize(toSun + geometryNormal * 0.35))), 2.0);
float wrap = saturate((facing + 0.6) / 1.6) - saturate(facing);
reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.1, 1.12, 0.7) * directionalLights[0].color * RECIPROCAL_PI * (behind * 1.3 + wrap * 0.55) * vNear.z;
#endif
reflectedLight.directDiffuse *= open;
reflectedLight.indirectDiffuse *= mix(0.45, 1.0, vGi.a);
reflectedLight.indirectDiffuse += diffuseColor.rgb * (vGi.rgb * vNear.z * 0.5 + vec3(1.0, 0.42, 0.12) * vNear.x * 1.2);`
    );
  };
  return m;
}
/** The same growing and leaning, for the shadows. */
export function plantShadow(u: Glow) {
  const m = new THREE.MeshDepthMaterial({ map: leafTexture(), alphaTest: 0.42, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>${SHARED}`).replace("#include <begin_vertex>", GROW);
  };
  return m;
}

const UP = new THREE.Vector3(0, 1, 0);

/** Where each kind of plant stands. `lush` is 0 to 1. Grass and flowers come first, then the trees move in. */
export function plantings(lush: number, land: Land): Record<Shape, THREE.Matrix4[]> {
  const r = rng(311);
  const out: Record<Shape, THREE.Matrix4[]> = { tree: [], gold: [], bloom: [], pine: [], bush: [], grass: [], poppy: [], stone: [], gem: [] };
  const n = Math.round(900 + 1700 * lush);
  const woods = Object.entries(land.look.trees) as [Shape, number][];
  const pick = (x: number) => woods.find(([, w]) => (x -= w) < 0)?.[0] ?? woods[0][0];
  const d = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const spin = new THREE.Quaternion();
  for (let i = 0; i < n; i++) {
    const y = 1 - 2 * r();
    const a = r() * 6.283;
    const s = Math.sqrt(1 - y * y);
    d.set(Math.cos(a) * s, y, Math.sin(a) * s);
    const [roll, size, turn, which, wait] = [r(), r(), r(), r(), r()];
    const h = land.height(d);
    if (h < 0.017 || h > 0.2 || land.seam(d) > 0.08) continue;
    const wood = land.noise(d, 3.1, 2, 71);
    let kind: Shape;
    if (h > 0.115) kind = roll < 0.75 ? "pine" : "stone";
    else if (wood > 0.52) kind = roll < 0.86 ? pick(which * 100) : "bush";
    else kind = roll < 0.16 ? "bush" : roll < 0.5 ? "grass" : roll < 0.74 ? "poppy" : roll < 0.93 ? pick(which * 100) : roll < 0.96 ? "stone" : "gem";
    // A young planet has grass where the trees will be.
    if (wait > 0.12 + lush && kind in land.look.trees) kind = roll < 0.4 ? "bush" : roll < 0.7 ? "poppy" : "grass";
    q.setFromUnitVectors(UP, d).multiply(spin.setFromAxisAngle(UP, turn * 6.283));
    const k = 0.75 + size * 0.75;
    out[kind].push(new THREE.Matrix4().compose(d.clone().multiplyScalar(1 + h - 0.004), q, new THREE.Vector3(k, k * (0.9 + turn * 0.3), k)));
  }
  return out;
}

/** The brightest spots along the seams, for the light to shine out of. */
export function lightSpots(n: number, land: Land) {
  const r = rng(5);
  const all: { d: THREE.Vector3; s: number }[] = [];
  for (let i = 0; i < 2600; i++) {
    const y = 1 - 2 * r();
    const a = r() * 6.283;
    const w = Math.sqrt(1 - y * y);
    const d = new THREE.Vector3(Math.cos(a) * w, y, Math.sin(a) * w);
    const s = land.seam(d);
    if (s > 0.3) all.push({ d, s });
  }
  const kept: THREE.Vector3[] = [];
  for (const { d } of all.sort((a, b) => b.s - a.s)) {
    if (kept.length >= n) break;
    if (kept.every((k) => k.dot(d) < 0.94)) kept.push(d);
  }
  return kept;
}

/** Cut crystal: bright faces, dark ones, cracks inside, and a glow from the middle. */
export function gemMaterial(u: Glow) {
  return new THREE.ShaderMaterial({
    uniforms: u as never,
    vertexColors: true,
    vertexShader: `${SHARED}
uniform mat4 uInv; varying vec3 vP; varying vec3 vN; varying vec3 vEye; varying vec3 vC; varying vec3 vNear;
void main() {
  ${GROW}
#ifdef USE_INSTANCING
  vec4 p = instanceMatrix * vec4(transformed, 1.0);
  vN = normalize(mat3(instanceMatrix) * normal);
#else
  vec4 p = vec4(transformed, 1.0);
  vN = normal;
#endif
  vP = p.xyz;
  vC = color;
  vEye = (uInv * vec4(cameraPosition, 1.0)).xyz;
  vec3 dir = normalize(root);
  vNear = vec3(textureLod(uGlow, dir, 0.0).r, cloudy(vP, uSun), smoothstep(-0.2, 0.7, dot(dir, uSun)));
  gl_Position = projectionMatrix * modelViewMatrix * p;
}`,
    fragmentShader: `${SHARED}
varying vec3 vP; varying vec3 vN; varying vec3 vEye; varying vec3 vC; varying vec3 vNear;
void main() {
  vec3 n = normalize(vN), v = normalize(vEye - vP), up = normalize(vP);
  float nv = max(dot(n, v), 0.0), f = 0.06 + 0.94 * pow(1.0 - nv, 4.0);
  float lit = vNear.z * (1.0 - 0.6 * vNear.y);
  // Look through the face, bent like glass, and find what's inside.
  vec3 in1 = refract(-v, n, 0.62);
  float a = nz((vP + in1 * 0.03) * 62.0).w, b = nz((vP + in1 * 0.07) * 40.0 + 5.0).w;
  float crack = pow(1.0 - abs(a - b), 14.0);
  float through = pow(max(dot(in1, uSun), 0.0), 2.0);
  vec3 c = vC * vC * (0.3 + 0.5 * max(dot(n, uSun), 0.0) * lit + 0.35 * b);
  c += vC * (0.4 * crack + through * 1.1 * lit + 0.28 * pow(nv, 3.0) * uHdr);
  vec3 r = reflect(-v, n);
  vec3 sky = mix(vec3(1.0, 0.62, 0.3), vec3(0.62, 0.84, 1.0), smoothstep(-0.4, 0.5, dot(r, up))) * (0.25 + 0.75 * lit);
  // Edges split the light a little.
  sky *= 0.8 + 0.35 * cos(vec3(0.0, 2.1, 4.2) + dot(n, v) * 9.0 + a * 4.0);
  c = mix(c, sky, f * 0.75);
  c += pow(max(dot(r, uSun), 0.0), 90.0) * lit * 1.6 * uHdr + vec3(1.0, 0.45, 0.12) * vNear.x * 0.4;
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  });
}
