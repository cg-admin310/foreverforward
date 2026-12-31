// The sea on the planet.

import * as THREE from "three";
import { SHARED, type Glow } from "./shade";

/* Gerstner waves wrapped around a ball. Water moves toward the top of each wave, so crests are sharp and troughs are wide. */
const WAVES = /* glsl */ `
void wave(vec3 p, vec3 k, float f, float a, float speed, inout vec3 off, inout vec3 slope, inout float crest) {
  float ph = dot(k, p) * f - uTime * speed;
  vec3 t = k - p * dot(k, p);
  float s = sin(ph), c = cos(ph);
  off += p * a * s + t * a * 0.85 * c;
  slope += t * a * f * c / max(0.35, 1.0 - 0.85 * a * f * s);
  crest += s * a;
}
void sea(vec3 p, float amp, out vec3 off, out vec3 slope, out float crest) {
  off = vec3(0.0); slope = vec3(0.0); crest = 0.0;
  wave(p, normalize(vec3(0.8, 0.3, 0.5)), 24.0, 0.0044 * amp, 0.9, off, slope, crest);
  wave(p, normalize(vec3(-0.4, 0.7, 0.6)), 33.0, 0.0031 * amp, 1.15, off, slope, crest);
  wave(p, normalize(vec3(0.5, -0.6, 0.7)), 47.0, 0.0021 * amp, 1.4, off, slope, crest);
  wave(p, normalize(vec3(-0.7, -0.2, 0.7)), 71.0, 0.0012 * amp, 1.8, off, slope, crest);
}`;

const SEA_V = /* glsl */ `${SHARED}${WAVES}
uniform mat4 uInv; varying vec3 vP; varying vec3 vAt; varying vec3 vEye;
void main() {
  vP = normalize(position);
  vec3 off, slope; float crest;
  sea(vP, smoothstep(0.0, 0.05, -textureLod(uMap, vP, 0.0).a), off, slope, crest);
  vAt = vP * 1.002 + off;
  vEye = (uInv * vec4(cameraPosition, 1.0)).xyz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(vAt, 1.0);
}`;
const SEA_F = /* glsl */ `${SHARED}${WAVES}
varying vec3 vP; varying vec3 vAt; varying vec3 vEye; uniform vec3 uShallow; uniform vec3 uDeep;
void main() {
  vec3 p = normalize(vP);
  float depth = max(0.0, -texture(uMap, p).a);
  vec3 off, slope; float crest;
  sea(p, smoothstep(0.0, 0.05, depth), off, slope, crest);
  vec4 a = nz(p * 34.0 + vec3(uTime * 0.22, 0.0, uTime * 0.13));
  vec4 b = nz(p * 71.0 - vec3(0.0, uTime * 0.3, uTime * 0.17));
  slope += (a.xyz + b.xyz * 0.7) * 0.055;
  slope -= p * dot(slope, p);
  vec3 n = normalize(p - slope);
  vec3 v = normalize(vEye - vAt);
  float nv = max(dot(n, v), 0.0);
  float shade = cloudy(p, uSun);
  float day = smoothstep(-0.25, 0.75, dot(p, uSun));
  float lit = 0.16 + 0.95 * day * (1.0 - 0.45 * shade);

  // Red goes first, then green. That's why deep water is blue.
  vec3 through = exp(-vec3(44.0, 15.0, 11.0) * depth / max(nv, 0.3));
  float body = 1.0 - dot(through, vec3(0.2, 0.4, 0.4));
  vec3 c = mix(uShallow * 1.7, uDeep * 1.7 + vec3(0.0, 0.1, 0.18), smoothstep(0.0, 0.085, depth)) * lit;
  // Sun coming through the tops of the waves.
  float top = smoothstep(0.0, 0.007, crest);
  float behind = pow(max(dot(v, -normalize(uSun + n * 0.45)), 0.0), 3.0);
  c += vec3(0.05, 0.75, 0.6) * (behind * 0.9 + 0.16 * day) * top;
  // And from the light inside.
  c += vec3(1.0, 0.45, 0.12) * texture(uGlow, p).r * 0.3;

  vec3 r = reflect(-v, n);
  r = normalize(r + p * max(0.0, 0.04 - dot(r, p)));
  float up = dot(r, p);
  vec3 sky = mix(vec3(0.5, 0.8, 1.0), vec3(0.07, 0.24, 0.62), sqrt(max(up, 0.0))) * (0.12 + 0.88 * day);
  sky = mix(sky, vec3(1.0, 0.97, 0.93) * (0.15 + 0.85 * day), cloudy(vAt, r) * 0.85);
#ifdef FINE
  // Follows the reflection until it runs into a hill.
  vec3 q = vAt;
  for (int i = 0; i < 12; i++) {
    q += r * (0.01 + 0.007 * float(i));
    vec4 m = textureLod(uMap, normalize(q), 0.0);
    if (m.a > 0.0 && length(q) - 1.0 < m.a) { sky = m.rgb * (0.2 + 0.85 * day); break; }
  }
#endif
  float f = 0.03 + 0.97 * pow(1.0 - nv, 5.0);
  float glint = pow(max(dot(n, normalize(uSun + v)), 0.0), 260.0) * day * (1.0 - shade);

  // Foam rides in on the shore in lines, and breaks up.
  float wash = depth + (a.w - 0.5) * 0.011;
  float line = smoothstep(0.35, 0.95, sin(wash * 620.0 + uTime * 1.6 + b.w * 3.0)) * smoothstep(0.02, 0.004, wash) * smoothstep(0.25, 0.6, b.w);
  float foam = clamp(smoothstep(0.006, 0.0005, wash) * 0.9 + line * 0.75 + smoothstep(0.0062, 0.0095, crest) * smoothstep(0.45, 0.75, a.w) * 0.6, 0.0, 1.0);

  float solid = max(body, f);
  vec3 o = mix(c * body, sky, f);
  o = mix(o, vec3(0.96, 1.0, 1.0) * lit, foam);
  gl_FragColor = vec4(o + vec3(1.0, 0.93, 0.78) * glint * 2.2 * uHdr, max(solid, foam));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export const seaMaterial = (u: Glow, fine: boolean) =>
  new THREE.ShaderMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: true, defines: fine ? { FINE: 1 } : {}, uniforms: u as never, vertexShader: SEA_V, fragmentShader: SEA_F });

/** Light bent by the waves, dancing on the sea floor. */
export const CAUSTICS = /* glsl */ `
float caustics(vec3 p) {
  vec3 bend = nz(p * 12.0 + uTime * 0.12).xyz * 0.5;
  float a = nz(p * 30.0 + bend + vec3(uTime * 0.35, 0.0, 0.0)).w;
  float b = nz(p * 30.0 - bend + vec3(3.7, uTime * 0.28, 1.3)).w;
  return pow(clamp(1.0 - abs(a - b) * 3.4, 0.0, 1.0), 5.0);
}`;
