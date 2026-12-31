"use client";

// What the mall and the museum are both made of: a glass roof with the evening sky
// over it, balconies full of plants, a polished floor with lit paths, and light shows.

import { createContext, useContext, useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Heavens, LEAVES, Stamps, TEAL, usePieces } from "@/components/lula/city-kit";
import type { V3 } from "./build";
import { Yard } from "./district";

export const PEARL = "#FBF3E8";
export const NAVY = "#1B2A48";
const Kit = createContext<ReturnType<typeof usePieces>["pieces"] | null>(null);
/** One set of shapes for the whole hall. */
export function KitRoom({ children }: { children: React.ReactNode }) {
  const kit = usePieces();
  return <Kit.Provider value={kit.pieces}>{children}</Kit.Provider>;
}
/** Things that hold still next to each other, drawn together. `make` has to be the same function every time. */
export function Built({ make, shade }: { make: (y: Yard) => void; shade?: boolean }) {
  const pieces = useContext(Kit)!;
  const bags = useMemo(() => {
    const y = new Yard();
    make(y);
    return [...y.tiles].flatMap(([k, t]) => [...t].map(([piece, bag]) => ({ key: k + piece, piece, bag })));
  }, [make]);
  return bags.map((s) => <Stamps key={s.key} bag={s.bag} shape={pieces[s.piece][0]} paint={pieces[s.piece][1]} shade={shade} />);
}
export function Spin({ at, speed = 0.25, bob = 0, children }: { at: V3; speed?: number; bob?: number; children: React.ReactNode }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    g.current!.rotation.y = clock.elapsedTime * speed;
    g.current!.position.y = at[1] + (bob ? Math.sin(clock.elapsedTime * 1.1 + at[0]) * bob : 0);
  });
  return (
    <group ref={g} position={at}>
      {children}
    </group>
  );
}

const make = (o: THREE.ShaderMaterialParameters) => new THREE.ShaderMaterial(o);
function useShader(o: () => THREE.ShaderMaterialParameters) {
  // eslint-disable-next-line react-hooks/exhaustive-deps -- made once
  const m = useMemo(() => make({ ...o(), uniforms: { t: { value: 0 }, ...o().uniforms } }), []);
  useEffect(() => () => m.dispose(), [m]);
  useFrame(({ clock }) => void (m.uniforms.t.value = clock.elapsedTime));
  return m;
}
const PLACE = "varying vec2 u;varying vec3 w;varying vec3 nn;void main(){u=uv;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;nn=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*p;}";

/** Polished stone with the sky in it. `paths` are lit lines from the middle to each place worth walking to. */
export function Shine({ w, d, paths, stone, light, roof, ring = 5 }: { w: number; d: number; paths: [number, number][]; stone: string; light: string; /** Half as wide as the glass overhead. */ roof: number; /** How big the lit circle in the middle is. */ ring?: number }) {
  const mat = useShader(() => ({
    vertexShader: PLACE,
    uniforms: { p: { value: Array.from({ length: 8 }, (_, i) => new THREE.Vector2(...(paths[i] ?? [0, 0]))) }, stone: { value: new THREE.Color(stone) }, lit: { value: new THREE.Color(light) }, roof: { value: roof }, ring: { value: ring } },
    fragmentShader: `varying vec3 w;uniform float t,roof,ring;uniform vec2 p[8];uniform vec3 stone,lit;
float line(vec2 a,vec2 b){float k=clamp(dot(a,b)/max(dot(b,b),.01),0.,1.);return length(a-b*k);}
float edge(float d,float r){float f=max(fwidth(d),.004);return 1.-smoothstep(r-f,r+f,d);}
float h(vec2 q){return fract(sin(dot(q,vec2(41.3,289.1)))*4375.5);}
void main(){vec2 q=w.xz;vec2 cell=floor(q/3.);vec2 g=abs(fract(q/3.)-.5);
vec3 k=stone*(.93+.07*h(cell));
k*=1.-.09*edge(.5-max(g.x,g.y),.008);
vec3 e=normalize(cameraPosition-w);float f=pow(1.-max(e.y,0.),3.);
vec2 r=q-e.xz/max(e.y,.12)*7.;
float sky=1.-smoothstep(roof*.8,roof*1.15,abs(r.x));float rib=smoothstep(.0,.35,abs(fract(r.y/5.)-.5));
k=mix(k,mix(vec3(1.,.76,.66),vec3(.74,.6,.95),smoothstep(-18.,18.,r.y))*(.75+.25*rib),sky*(.16+.5*f));
float a=length(q);float near=9.;for(int i=0;i<8;i++){if(dot(p[i],p[i])<.5)continue;near=min(near,line(q,p[i]));}
near=max(near,ring-a);
float run=.65+.35*sin(a*1.3-t*2.2);
k=mix(k,lit,edge(near,.07)*run);k+=lit*.13*exp(-near*2.4)*run;
for(int i=0;i<2;i++){float R=i==0?ring:ring+.5;float o=abs(a-R);k=mix(k,lit,edge(o,i==0?.07:.03));k+=lit*.12*exp(-o*2.6);}
gl_FragColor=vec4(k,1.);}`,
  }));
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} material={mat}>
      <planeGeometry args={[w * 2, d * 2]} />
    </mesh>
  );
}

/** A soft cone of light, like something is being beamed up. */
export function Beam({ at, r = 1, h = 3, color = TEAL, power = 0.5 }: { at: V3; r?: number; h?: number; color?: string; power?: number }) {
  const mat = useShader(() => ({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: PLACE,
    uniforms: { c: { value: new THREE.Color(color) }, a: { value: power } },
    fragmentShader: "varying vec2 u;varying vec3 w,nn;uniform vec3 c;uniform float t,a;void main(){float side=abs(dot(normalize(cameraPosition-w),normalize(nn)));float band=.75+.25*sin(u.y*40.-t*3.);gl_FragColor=vec4(c*a*pow(1.-u.y,1.7)*smoothstep(0.,.6,side)*band,1.);}",
  }));
  return (
    <mesh position={[at[0], at[1] + h / 2, at[2]]} material={mat}>
      <cylinderGeometry args={[r * 1.25, r, h, 36, 1, true]} />
    </mesh>
  );
}

/** A planet made of light. It starts red and dry, gets water, then turns green, then starts over. */
export const STAGES = 24;
export function Planet({ at, r }: { at: V3; r: number }) {
  const land = useShader(() => ({
    vertexShader: "varying vec3 o,n,w;void main(){o=normalize(position);n=normalize(mat3(modelMatrix)*normal);vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}",
    fragmentShader: `varying vec3 o,n,w;uniform float t;
float h(vec3 q){q=fract(q*.3183+.1);q*=17.;return fract(q.x*q.y*q.z*(q.x+q.y+q.z));}
float s(vec3 q){vec3 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float m(vec3 q){return s(q)*.5+s(q*2.03+3.)*.26+s(q*4.1+7.)*.14+s(q*8.2)*.1;}
void main(){vec3 q=o*2.1+11.;float a=m(q);float k=mod(t,${STAGES}.)/${STAGES}.;
float wet=smoothstep(.2,.5,k)*(1.-smoothstep(.95,1.,k));float green=smoothstep(.45,.8,k)*(1.-smoothstep(.95,1.,k));
vec3 red=mix(vec3(.5,.16,.1),vec3(.95,.5,.28),smoothstep(.3,.7,a+.15*s(o*14.)));
float sea=mix(.12,.5,wet);float shore=smoothstep(sea-.012,sea+.012,a);
float life=smoothstep(.0,.12,green-abs(m(o*4.+3.)-.5)*1.4-.12*step(a,sea));
vec3 soil=mix(red,mix(vec3(.2,.55,.28),vec3(.5,.75,.32),s(o*9.)),life);
vec3 water=mix(vec3(.04,.3,.6),vec3(.15,.72,.8),smoothstep(sea-.12,sea,a));
vec3 c=mix(water,soil,shore);
float cloud=smoothstep(.55,.72,m(o*3.+vec3(t*.05,0.,t*.03)))*wet;c=mix(c,vec3(1.),cloud*.8);
float sun=.42+.75*max(0.,dot(n,normalize(vec3(.5,.6,.65))));
float rim=pow(1.-max(0.,dot(n,normalize(cameraPosition-w))),2.6);
gl_FragColor=vec4(c*sun+mix(vec3(1.,.5,.3),vec3(.36,.95,.88),wet)*rim*.85,1.);}`,
  }));
  return (
    <group position={at}>
      <Spin at={[0, 0, 0]} speed={0.16}>
        <mesh material={land}>
          <sphereGeometry args={[r, 64, 40]} />
        </mesh>
      </Spin>
      <Halo r={r} />
    </group>
  );
}
/** Rings with little satellites going around. */
export function Halo({ r, color = TEAL }: { r: number; color?: string }) {
  return [[1.35, 0.35, 0.3], [1.6, -0.5, -0.22]].map(([k, tilt, speed], i) => (
    <group key={k} rotation={[Math.PI / 2 + tilt, 0, tilt * 0.6]}>
      <mesh>
        <torusGeometry args={[r * k, 0.022 + i * 0.012, 6, 90]} />
        <meshBasicMaterial color={i ? "#FFC93C" : color} toneMapped={false} />
      </mesh>
      <Orbit r={r * k} speed={speed} />
    </group>
  ));
}
function Orbit({ r, speed }: { r: number; speed: number }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => void (g.current!.rotation.z = clock.elapsedTime * speed));
  return (
    <group ref={g}>
      {[0, 2.2, 4.1].map((a) => (
        <group key={a} position={[Math.cos(a) * r, Math.sin(a) * r, 0]} rotation={[0, 0, a]}>
          <mesh>
            <boxGeometry args={[0.18, 0.18, 0.24]} />
            <meshLambertMaterial color="#FFFFFF" />
          </mesh>
          <mesh>
            <boxGeometry args={[0.13, 0.72, 0.03]} />
            <meshLambertMaterial color="#2C5FA8" emissive="#16345E" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Delivery drones on their rounds, high up. */
export function Couriers({ w, d, y, n = 5 }: { w: number; d: number; y: number; n?: number }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    g.current!.children.forEach((c, i) => {
      const a = clock.elapsedTime * 0.16 + (i / n) * Math.PI * 2;
      // Straight down the sides and around the ends.
      const [cx, cz] = [Math.cos(a), Math.sin(a)];
      const k = 1 / Math.pow(cx ** 4 + cz ** 4, 0.25);
      c.position.set(cx * k * w, y + Math.sin(a * 3 + i) * 0.35, cz * k * d);
      c.rotation.set(0, -a, 0);
    });
  });
  const crate = ["#FF8A5C", "#FFC93C", "#19C3A6", "#8E7BFF"];
  return (
    <group ref={g}>
      {Array.from({ length: n }, (_, i) => (
        <group key={i}>
          <mesh scale={[0.7, 0.24, 0.7]}>
            <sphereGeometry args={[1, 20, 12]} />
            <meshLambertMaterial color={PEARL} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.72, 0.04, 6, 30]} />
            <meshBasicMaterial color={TEAL} toneMapped={false} />
          </mesh>
          <mesh position={[0, -0.45, 0]}>
            <boxGeometry args={[0.62, 0.5, 0.62]} />
            <meshLambertMaterial color={crate[i % 4]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** The shell: walls, a balcony all the way around, and a long glass roof. */
export function shell(y: Yard, w: number, d: number, roof: number, wall: string, glow: string, /** No plants over the front wall this far from its middle, where something needs to be read. */ clear = 0) {
  const up = 7;
  const top = 12;
  // Lower walls, then the balcony, then lit rooms behind it.
  for (const s of [-1, 1]) {
    y.put("box", [0, up / 2, s * (d + 1.4)], [w * 2 + 4, up, 1], wall);
    y.put("box", [s * (w + 1.4), up / 2, 0], [1, up, d * 2 + 4], wall);
    y.put("box", [0, up, s * (d - 0.4)], [w * 2 + 3, 0.6, 3.6], PEARL);
    y.put("box", [s * (w - 0.4), up, 0], [3.6, 0.6, d * 2 + 3], PEARL);
    y.put("glow", [0, up - 0.32, s * (d - 2.15)], [w * 2 - 4, 0.07, 0.1], glow);
    y.put("glow", [s * (w - 2.15), up - 0.32, 0], [0.1, 0.07, d * 2 - 4], glow);
    y.put("glow", [0, 0.12, s * (d + 0.88)], [w * 2 + 2, 0.1, 0.06], glow);
    y.put("glow", [s * (w + 0.88), 0.12, 0], [0.06, 0.1, d * 2 + 2], glow);
    for (let i = 0; i < 4; i++) y.put("storey", [(i - 1.5) * ((w * 2 + 2) / 4), up + 2.4, s * (d + 1.2)], [(w * 2 + 2) / 4, 4.4, 0.5]);
    for (let i = 0; i < 2; i++) y.put("storey", [s * (w + 1.2), up + 2.4, (i - 0.5) * (d + 1)], [0.5, 4.4, d + 1]);
    // Glass rails with plants spilling over them.
    y.put("glow", [0, up + 1.25, s * (d - 2.1)], [w * 2 - 4.2, 0.05, 0.07], "#D9FFFA");
    y.put("glow", [s * (w - 2.1), up + 1.25, 0], [0.07, 0.05, d * 2 - 4.2], "#D9FFFA");
    const spill = (x: number, z: number, ax: number, az: number) => {
      y.put("leaf", [x, up + 0.55, z], [0.75 + ax * 0.4, 0.5, 0.75 + az * 0.4], y.leaf(), [0, y.r() * 6, 0]);
      if (y.r() < 0.7) y.put("leaf", [x, up - y.range(0.3, 0.9), z - 0], [0.4, y.range(0.8, 1.5), 0.4], y.leaf());
    };
    for (let x = -w + 4; x < w - 3; x += 1.7) if (y.r() < 0.72 && (s > 0 || Math.abs(x) > clear)) spill(x + y.range(-0.4, 0.4), s * (d - 2.2), 1, 0);
    for (let z = -d + 4; z < d - 3; z += 1.7) if (y.r() < 0.72) spill(s * (w - 2.2), z + y.range(-0.4, 0.4), 0, 1);
  }
  /* The roof: white shoulders, and glass down the middle */
  for (const s of [-1, 1]) {
    const wide = w + 2 - roof;
    y.put("box", [s * (roof + wide / 2), top, 0], [wide, 0.7, d * 2 + 4], "#EFE6F2");
    y.put("glow", [s * (roof + 0.1), top - 0.2, 0], [0.12, 0.14, d * 2 + 2], glow);
    for (let z = -d + 3; z < d; z += 4.6) y.put("glow", [s * (roof + wide / 2), top - 0.38, z], [Math.max(1, wide - 3), 0.05, 0.22], "#FFF1D2");
  }
  y.put("vault", [0, top, 0], [roof, roof * 0.52, d * 2 + 4]);
  // Ribs, in short straight pieces. A hoop would hang down into the room.
  const rise = roof * 0.52;
  for (let z = -d; z <= d + 0.1; z += 4.25)
    for (let i = 0; i < 14; i++) {
      const [a, b] = [i, i + 1].map((k) => (k / 14) * Math.PI);
      const [dx, dy] = [(Math.cos(b) - Math.cos(a)) * roof, (Math.sin(b) - Math.sin(a)) * rise];
      y.put("box", [((Math.cos(a) + Math.cos(b)) / 2) * roof, top + ((Math.sin(a) + Math.sin(b)) / 2) * rise, z], [Math.hypot(dx, dy) + 0.08, 0.3, 0.3], "#FFFFFF", [0, 0, Math.atan2(dy, dx)]);
    }
  for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) y.put("box", [Math.sin(a) * roof, top + Math.cos(a) * roof * 0.52, 0], [0.12, 0.12, d * 2 + 2], "#FFFFFF");
}
/** Lights, sky and floor for a hall. */
export function Hall({ children }: { children: React.ReactNode }) {
  return (
    <KitRoom>
      <hemisphereLight args={["#FFF7F0", "#A79AC4", 2.2]} />
      <directionalLight position={[-8, 20, 6]} intensity={1.5} color="#FFE2C0" />
      <Heavens mist={false} />
      {children}
    </KitRoom>
  );
}
export const greens = (y: Yard, x: number, z: number, r: number, bloom?: string) => {
  y.put("lip", [x, 0.32, z], [r, 0.64, r], PEARL);
  y.put("lip", [x, 0.1, z], [r + 0.1, 0.08, r + 0.1], TEAL);
  y.put("lip", [x, 0.62, z], [r - 0.18, 0.1, r - 0.18], "#5B3A2A");
  y.tree(x, 0.6, z, 1.1, bloom);
  for (let i = 0; i < 6; i++) y.put("leaf", [x + Math.cos(i * 1.05) * (r - 0.55), 0.85, z + Math.sin(i * 1.05) * (r - 0.55)], [0.5, 0.4, 0.5], LEAVES[i % 5], [0, i, 0]);
};
