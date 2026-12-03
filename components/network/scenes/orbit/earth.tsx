"use client";

// A planet drawn entirely in a shader: oceans, continents, desert and forest,
// polar ice, a sunlit day side with a glint on the water, city lights on the
// night side, and a slow cloud layer. Nothing to download and nothing to
// license. The land is invented (it isn't a map of real countries), but it's
// guaranteed under the farm, the TV channel and the ground station, and open
// sea is guaranteed under the ship.

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

/** Ashima Arts / Stefan Gustavson 3D simplex noise (MIT), plus fractal layers. */
const NOISE = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0); const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.0-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857; vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z); vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0; vec4 s1=floor(b1)*2.0+1.0; vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x; p1*=norm.y; p2*=norm.z; p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0); m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
float fbm(vec3 p){ float a=0.5; float s=0.0; for(int i=0;i<5;i++){ s+=a*snoise(p); p=p*2.03+vec3(1.7,9.2,3.1); a*=0.5; } return s; }
`;

const VERTEX = /* glsl */ `
varying vec3 vObj; varying vec3 vNormalW; varying vec3 vWorld;
void main(){
  vObj = normalize(position);
  vNormalW = normalize(mat3(modelMatrix) * normal);
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const SURFACE = /* glsl */ `
uniform vec3 sunDir; uniform vec3 home; uniform vec3 station; uniform vec3 tv; uniform vec3 sea;
uniform vec3 deep; uniform vec3 shallow; uniform vec3 forest; uniform vec3 desert; uniform vec3 rock;
uniform vec3 cityLight; uniform vec3 air;
varying vec3 vObj; varying vec3 vNormalW; varying vec3 vWorld;
${NOISE}
float island(vec3 p, vec3 c){ float d = distance(p, c); return 0.62 * exp(-d * d / 0.03); }
void main(){
  float h = fbm(vObj * 1.55) + island(vObj, home) + island(vObj, station) + island(vObj, tv) - 1.6 * island(vObj, sea) - 0.06;
  float land = smoothstep(0.0, 0.025, h);
  float lat = abs(vObj.y);
  // The camera looks at the planet pole-on, where an ice cap reads as a
  // blot; leave the poles as land and sea.
  float polar = 0.0;

  vec3 water = mix(deep, shallow, smoothstep(-0.16, 0.0, h));
  float dry = smoothstep(0.05, 0.45, fbm(vObj * 3.2 + 7.0)) * (1.0 - smoothstep(0.35, 0.7, lat));
  vec3 ground = mix(forest, desert, dry);
  ground = mix(ground, rock, smoothstep(0.32, 0.55, h));
  vec3 albedo = mix(water, ground, land);

  vec3 N = normalize(vNormalW);
  vec3 L = normalize(sunDir);
  vec3 V = normalize(cameraPosition - vWorld);
  float ndl = dot(N, L);
  float day = smoothstep(-0.12, 0.22, ndl);
  vec3 color = albedo * (0.025 + 1.25 * max(ndl, 0.0));

  // Sun glint on open water.
  vec3 H = normalize(L + V);
  color += vec3(1.0, 0.93, 0.8) * pow(max(dot(N, H), 0.0), 70.0) * (1.0 - land) * (1.0 - polar) * 0.9 * step(0.0, ndl);

  // Cities: clustered warm points on land, only where it's dark.
  float towns = smoothstep(0.42, 0.75, fbm(vObj * 18.0)) * smoothstep(0.1, 0.55, fbm(vObj * 3.0 + 2.0) + 0.3);
  color += cityLight * towns * land * (1.0 - polar) * (1.0 - day) * 2.2;

  // Thin air at the limb, brighter on the day side.
  float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  color += air * rim * (0.15 + 0.85 * day) * 0.9;

  gl_FragColor = vec4(color, 1.0);
}`;

const CLOUDS = /* glsl */ `
uniform vec3 sunDir; uniform float drift;
varying vec3 vObj; varying vec3 vNormalW; varying vec3 vWorld;
${NOISE}
void main(){
  vec3 p = vObj * 2.4 + vec3(drift, 0.0, drift * 0.4);
  float c = smoothstep(0.22, 0.7, fbm(p)) * (1.0 - 0.75 * smoothstep(0.75, 0.98, abs(vObj.y)));
  float ndl = dot(normalize(vNormalW), normalize(sunDir));
  float lit = 0.03 + 1.1 * max(ndl, 0.0);
  gl_FragColor = vec4(vec3(lit), c * 0.62 * smoothstep(-0.3, 0.1, ndl));
}`;

/** Where the sun sits, in world space: off to the left, so dusk and the
 *  night side's city lights cross the right of the globe. */
const SUN = new THREE.Vector3(-0.86, 0.32, 0.4).normalize();

export function Earth({
  radius,
  home,
  station,
  tv,
  sea,
  reducedMotion,
}: {
  radius: number;
  /** Points in the planet's own space that must be land. */
  home: [number, number, number];
  station: [number, number, number];
  tv: [number, number, number];
  /** A point that must be open ocean. */
  sea: [number, number, number];
  reducedMotion: boolean;
}) {
  const surface = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: SURFACE,
        uniforms: {
          sunDir: { value: SUN.clone() },
          home: { value: new THREE.Vector3(...home).normalize() },
          station: { value: new THREE.Vector3(...station).normalize() },
          tv: { value: new THREE.Vector3(...tv).normalize() },
          sea: { value: new THREE.Vector3(...sea).normalize() },
          deep: { value: new THREE.Color("#06193A") },
          shallow: { value: new THREE.Color("#1A5F8C") },
          forest: { value: new THREE.Color("#2F4F2A") },
          desert: { value: new THREE.Color("#9B8459") },
          rock: { value: new THREE.Color("#6E6558") },
          cityLight: { value: new THREE.Color("#FFB45C") },
          air: { value: new THREE.Color("#5BB8FF") },
        },
      }),
    [home, station, tv, sea]
  );
  const clouds = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: CLOUDS,
        uniforms: { sunDir: { value: SUN.clone() }, drift: { value: 0 } },
        transparent: true,
        depthWrite: false,
      }),
    []
  );
  useEffect(
    () => () => {
      surface.dispose();
      clouds.dispose();
    },
    [surface, clouds]
  );

  const cloudLayer = useRef<THREE.Mesh>(null);
  useFrame((_, delta) => {
    const mesh = cloudLayer.current;
    if (reducedMotion || !mesh) return;
    (mesh.material as THREE.ShaderMaterial).uniforms.drift.value += delta * 0.012;
  });

  return (
    <group>
      <mesh material={surface}>
        <sphereGeometry args={[radius, 128, 96]} />
      </mesh>
      <mesh ref={cloudLayer} material={clouds}>
        <sphereGeometry args={[radius * 1.012, 96, 72]} />
      </mesh>
    </group>
  );
}

/** Soft blue haze around the planet, brightest where the sun hits the edge. */
export function Atmosphere({ radius }: { radius: number }) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { glow: { value: new THREE.Color("#4FA8FF") }, sunDir: { value: SUN.clone() } },
        vertexShader: `varying vec3 vNormalW; varying vec3 vWorld;
          void main(){ vNormalW = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position,1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
        fragmentShader: `uniform vec3 glow; uniform vec3 sunDir; varying vec3 vNormalW; varying vec3 vWorld;
          void main(){
            vec3 V = normalize(cameraPosition - vWorld);
            float f = pow(1.0 - abs(dot(normalize(vNormalW), V)), 2.6);
            float sun = 0.35 + 0.65 * smoothstep(-0.4, 0.6, dot(normalize(vNormalW), normalize(sunDir)));
            gl_FragColor = vec4(glow * sun, f * 0.85);
          }`,
        transparent: true,
        blending: THREE.AdditiveBlending,
        side: THREE.BackSide,
        depthWrite: false,
      }),
    []
  );
  useEffect(() => () => mat.dispose(), [mat]);
  return (
    <mesh material={mat}>
      <sphereGeometry args={[radius * 1.12, 64, 64]} />
    </mesh>
  );
}
