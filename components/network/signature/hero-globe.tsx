"use client";

// A slow, label-free night-side Earth with a few satellites for a course
// page hero. It sits behind text, so it's kept quiet and light: the sun is
// behind the planet's left edge (a thin lit crescent, city lights across the
// rest), three thin orbits, five small satellites, and nothing renders while
// it's scrolled out of view. With reduced motion it's one still frame. Where
// 3D isn't available it renders nothing and the page's own background shows.

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useSceneSupport } from "@/components/network/scenes/shared";
import { PALETTES, type ScenePalette } from "@/components/network/scenes/theme";

/*
 * The planet shader is adapted from components/network/scenes/orbit/earth.tsx
 * (same noise, same idea: invented continents, a lit day side, city lights
 * at night). Copied rather than imported so the hero doesn't depend on a
 * scene's internals; trimmed to four noise layers and no cloud layer, and
 * colored from the course palette.
 */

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
float fbm(vec3 p){ float a=0.5; float s=0.0; for(int i=0;i<4;i++){ s+=a*snoise(p); p=p*2.03+vec3(1.7,9.2,3.1); a*=0.5; } return s; }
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
uniform vec3 sunDir;
uniform vec3 deep; uniform vec3 shallow; uniform vec3 forest; uniform vec3 desert; uniform vec3 nightLand;
uniform vec3 cityLight; uniform vec3 air;
varying vec3 vObj; varying vec3 vNormalW; varying vec3 vWorld;
${NOISE}
void main(){
  float h = fbm(vObj * 1.55) - 0.04;
  float land = smoothstep(0.0, 0.025, h);
  float lat = abs(vObj.y);

  vec3 water = mix(deep, shallow, smoothstep(-0.16, 0.0, h));
  float dry = smoothstep(0.05, 0.45, fbm(vObj * 3.2 + 7.0)) * (1.0 - smoothstep(0.35, 0.7, lat));
  vec3 ground = mix(forest, desert, dry);

  vec3 N = normalize(vNormalW);
  vec3 L = normalize(sunDir);
  vec3 V = normalize(cameraPosition - vWorld);
  float ndl = dot(N, L);
  float day = smoothstep(-0.12, 0.22, ndl);

  // Day side lit by the sun; the night side keeps a faint shape in the course's colors.
  vec3 lit = mix(water, ground, land) * (0.02 + 1.2 * max(ndl, 0.0));
  vec3 dark = mix(deep, nightLand, land * 0.9);
  vec3 color = mix(dark, lit, day);

  // Sun glint on open water.
  vec3 H = normalize(L + V);
  color += vec3(1.0, 0.93, 0.8) * pow(max(dot(N, H), 0.0), 70.0) * (1.0 - land) * 0.8 * step(0.0, ndl);

  // Cities: clustered warm points on land, only where it's dark.
  float towns = smoothstep(0.42, 0.75, fbm(vObj * 18.0)) * smoothstep(0.1, 0.55, fbm(vObj * 3.0 + 2.0) + 0.3);
  color += cityLight * towns * land * (1.0 - day) * 1.8;

  // Thin air at the limb, brighter toward the sun.
  float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  color += air * rim * (0.25 + 0.75 * day) * 0.8;

  gl_FragColor = vec4(color, 1.0);
}`;

/** The sun sits behind the planet, off its left edge: a thin dusk crescent on the left, night everywhere else. */
const SUN = new THREE.Vector3(-0.92, 0.28, -0.55).normalize();
const RADIUS = 2;

interface Orbit {
  radius: number;
  tilt: [number, number, number];
  speed: number;
  /** Where each satellite starts round the orbit, in radians. */
  sats: number[];
}

const ORBITS: Orbit[] = [
  { radius: 2.42, tilt: [1.15, 0, 0.35], speed: 0.16, sats: [0.4, 2.6] },
  { radius: 2.72, tilt: [0.32, 0.5, -0.22], speed: 0.11, sats: [1.3, 4.1] },
  { radius: 3.15, tilt: [-0.55, 1.1, 0.18], speed: 0.07, sats: [5.2] },
];

function circle(radius: number, n = 160): THREE.BufferGeometry {
  const pts = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    pts[i * 3] = Math.cos(a) * radius;
    pts[i * 3 + 2] = Math.sin(a) * radius;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pts, 3));
  return g;
}

function useKit(palette: ScenePalette, signal: string, gold: string) {
  const kit = useMemo(() => {
    const color = (c: string) => new THREE.Color(c);
    return {
      surface: new THREE.ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: SURFACE,
        uniforms: {
          sunDir: { value: SUN.clone() },
          deep: { value: color(palette.bg).lerp(color(palette.panel), 0.55) },
          shallow: { value: color(palette.raised) },
          forest: { value: color("#2F4F2A") },
          desert: { value: color("#8C7A55") },
          nightLand: { value: color(palette.raised).lerp(color(palette.body), 0.25) },
          cityLight: { value: color(gold) },
          air: { value: color(signal) },
        },
      }),
      haze: new THREE.ShaderMaterial({
        uniforms: { glow: { value: color(signal) }, sunDir: { value: SUN.clone() } },
        vertexShader: `varying vec3 vNormalW; varying vec3 vWorld;
          void main(){ vNormalW = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position,1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
        fragmentShader: `uniform vec3 glow; uniform vec3 sunDir; varying vec3 vNormalW; varying vec3 vWorld;
          void main(){
            vec3 V = normalize(cameraPosition - vWorld);
            float f = pow(1.0 - abs(dot(normalize(vNormalW), V)), 2.8);
            float sun = 0.3 + 0.7 * smoothstep(-0.4, 0.6, dot(normalize(vNormalW), normalize(sunDir)));
            gl_FragColor = vec4(glow * sun, f * 0.55);
          }`,
        transparent: true,
        blending: THREE.AdditiveBlending,
        side: THREE.BackSide,
        depthWrite: false,
      }),
      orbitLine: new THREE.LineBasicMaterial({ color: signal, transparent: true, opacity: 0.16, depthWrite: false }),
      rings: ORBITS.map((o) => circle(o.radius)),
      // Satellite parts, shared by all five.
      body: new THREE.BoxGeometry(0.07, 0.07, 0.09),
      wing: new THREE.BoxGeometry(0.075, 0.17, 0.004),
      boom: new THREE.CylinderGeometry(0.004, 0.004, 0.06, 6),
      dish: new THREE.ConeGeometry(0.03, 0.025, 14, 1, true),
      foil: new THREE.MeshStandardMaterial({ color: gold, metalness: 0.9, roughness: 0.35 }),
      cells: new THREE.MeshStandardMaterial({ color: "#1C2B57", metalness: 0.6, roughness: 0.3, emissive: palette.raised, emissiveIntensity: 0.25 }),
      steel: new THREE.MeshStandardMaterial({ color: "#C9CED6", metalness: 0.9, roughness: 0.3, side: THREE.DoubleSide }),
    };
  }, [palette, signal, gold]);
  useEffect(
    () => () => {
      for (const [key, part] of Object.entries(kit)) {
        if (key === "rings") (part as THREE.BufferGeometry[]).forEach((g) => g.dispose());
        else (part as THREE.Material | THREE.BufferGeometry).dispose();
      }
    },
    [kit]
  );
  return kit;
}

type Kit = ReturnType<typeof useKit>;

/** A small satellite: a foil-wrapped body, two solar wings, a dish facing the planet. */
function Satellite({ kit, angle, radius }: { kit: Kit; angle: number; radius: number }) {
  // Its +z faces away from the planet, its wings run across the orbit.
  return (
    <group position={[Math.cos(angle) * radius, 0, Math.sin(angle) * radius]} rotation={[0, Math.PI / 2 - angle, 0]} scale={1.5}>
      <mesh geometry={kit.body} material={kit.foil} />
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh geometry={kit.boom} material={kit.steel} position={[0, s * 0.06, 0]} />
          <mesh geometry={kit.wing} material={kit.cells} position={[0, s * 0.175, 0]} />
        </group>
      ))}
      <mesh geometry={kit.dish} material={kit.steel} position={[0, 0, -0.058]} rotation={[-Math.PI / 2, 0, 0]} />
    </group>
  );
}

function Globe({ palette, signal, gold, still }: { palette: ScenePalette; signal: string; gold: string; still: boolean }) {
  const kit = useKit(palette, signal, gold);
  const planet = useRef<THREE.Mesh>(null);
  const orbits = useRef<(THREE.Group | null)[]>([]);
  useFrame((_, delta) => {
    if (still) return;
    if (planet.current) planet.current.rotation.y += delta * 0.03;
    orbits.current.forEach((g, i) => {
      if (g) g.rotation.y += delta * ORBITS[i].speed;
    });
  });
  return (
    <group rotation={[0.3, 0, 0.12]}>
      <mesh ref={planet} material={kit.surface} rotation={[0, 2.2, 0]}>
        <sphereGeometry args={[RADIUS, 96, 64]} />
      </mesh>
      <mesh material={kit.haze}>
        <sphereGeometry args={[RADIUS * 1.1, 48, 32]} />
      </mesh>
      {ORBITS.map((o, i) => (
        <group key={i} rotation={o.tilt}>
          <lineLoop geometry={kit.rings[i]} material={kit.orbitLine} />
          <group ref={(el) => void (orbits.current[i] = el)}>
            {o.sats.map((a) => (
              <Satellite key={a} kit={kit} angle={a} radius={o.radius} />
            ))}
          </group>
        </group>
      ))}
    </group>
  );
}

export default function HeroGlobe({ signal, gold, palette }: { signal: string; gold: string; palette?: ScenePalette }) {
  const { ready, webgl, reducedMotion } = useSceneSupport();
  const wrap = useRef<HTMLDivElement>(null);
  const [onScreen, setOnScreen] = useState(true);
  const colors = palette ?? PALETTES.orbit;

  // Nothing needs drawing while the hero is scrolled out of view.
  useEffect(() => {
    const el = wrap.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting), { rootMargin: "100px" });
    io.observe(el);
    return () => io.disconnect();
  }, [ready, webgl]);

  if (!ready || !webgl) return null;
  return (
    <div ref={wrap} className="h-full w-full" aria-hidden>
      <Canvas
        camera={{ position: [0, 0, 7.2], fov: 40 }}
        dpr={[1, 1.5]}
        gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
        // With reduced motion, one still frame (redrawn only on resize).
        frameloop={reducedMotion ? "demand" : onScreen ? "always" : "never"}
      >
        <ambientLight intensity={0.25} />
        <hemisphereLight args={["#FFFFFF", colors.bg, 0.35]} />
        <directionalLight position={[SUN.x * 10, SUN.y * 10, SUN.z * 10]} intensity={1.8} />
        <directionalLight position={[3, 2, 8]} intensity={0.35} color="#BFD3FF" />
        <Globe palette={colors} signal={signal} gold={gold} still={reducedMotion} />
      </Canvas>
    </div>
  );
}
