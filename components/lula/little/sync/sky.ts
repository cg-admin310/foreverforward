// The sky behind the Full Sync page. Every part of the page has its own sky, and
// where two meet they pour into each other like paint instead of stopping at a line.

import * as THREE from "three";

export const CHAPTERS = 5;
/** Top of the sky, bottom of the sky, and the color drifting through it. */
const SKIES: [string, string, string][] = [
  ["#3fa9e6", "#a5def5", "#7fcbf2"],
  ["#0a1640", "#143072", "#1f6f9c"],
  ["#ffc647", "#ffe6a3", "#fff3cf"],
  ["#7fd9cb", "#dff6e4", "#ffffff"],
  ["#0b1230", "#3d3a8c", "#e8804a"],
];
const raw = (h: string) => {
  const n = parseInt(h.slice(1), 16);
  return new THREE.Vector3((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};

export const NOISE = /* glsl */ `
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ return noise(p)*.55 + noise(p*2.1+7.)*.3 + noise(p*4.3+19.)*.15; }`;

export function makeSky() {
  return new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      uSize: { value: new THREE.Vector2(1, 1) },
      uTime: { value: 0 },
      uRush: { value: 0 },
      uTop: { value: new Array(CHAPTERS).fill(1e5) },
      uA: { value: SKIES.map((s) => raw(s[0])) },
      uB: { value: SKIES.map((s) => raw(s[1])) },
      uC: { value: SKIES.map((s) => raw(s[2])) },
      uTouch: { value: new THREE.Vector2(-999, -999) },
    },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1., 1.); }`,
    fragmentShader: /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform vec2 uSize, uTouch; uniform float uTime, uRush, uTop[${CHAPTERS}];
uniform vec3 uA[${CHAPTERS}], uB[${CHAPTERS}], uC[${CHAPTERS}];
${NOISE}
vec3 sky(vec3 a, vec3 b, vec3 c, vec2 p, float k){
  vec2 q = p / 520.;
  float w = fbm(q + vec2(uTime*.03, fbm(q*1.4 - uTime*.04)*1.6));
  vec3 col = mix(a, b, smoothstep(0., 1., k));
  return mix(col, c, smoothstep(.5, .78, w) * .34);
}
void main(){
  vec2 p = vec2(vUv.x, 1. - vUv.y) * uSize;
  float k = p.y / uSize.y;
  float amp = min(74., uSize.x * .1) * (1. + min(uRush, 1.) * .5);
  // The pointer pushes the liquid around, a little.
  vec2 away = p - uTouch;
  float push = 34. * exp(-dot(away, away) / 26000.);
  float slow = fbm(vec2(p.x * .0042, p.y * .0052 - uTime * .1) + vec2(uTime * .06, 0.)) - .5;
  float quick = noise(vec2(p.x * .013 - uTime * .12, p.y * .015 + uTime * .1)) - .5;
  float lump = slow * amp * 2.5 + quick * amp * .75 + push;
  vec3 col = sky(uA[0], uB[0], uC[0], p, k);
  for (int i = 1; i < ${CHAPTERS}; i++) {
    float d = p.y - uTop[i] + lump;
    if (d < -90.) continue;
    vec3 next = sky(uA[i], uB[i], uC[i], p, k);
    // Two thin layers ahead of the pour, then the pour itself with a wet edge.
    col = mix(col, mix(col, next, .3), smoothstep(-52., -50., d));
    col = mix(col, mix(col, next, .5), smoothstep(-25., -23., d));
    col = mix(col, next, smoothstep(-1., 1., d));
    col += .22 * smoothstep(0., 3., d) * (1. - smoothstep(4., 15., d));
  }
  // Stars, only where it's dark.
  float dark = 1. - smoothstep(.16, .5, dot(col, vec3(.3, .6, .1)));
  vec2 g = floor(p / 46.), f = fract(p / 46.) - .5;
  float h = hash(g + 3.);
  float star = step(.72, h) * smoothstep(.05, .0, length(f - (vec2(hash(g), hash(g + 9.)) - .5) * .7));
  col += star * dark * (.55 + .35 * sin(uTime * .8 + h * 40.));
  gl_FragColor = vec4(col, 1.);
}`,
  });
}
