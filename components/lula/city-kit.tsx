"use client";

// What the city is made of. A few shapes stamped many times: Skyline Run and the
// district around the Center both build with these.

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { rng } from "@/lib/lula/math";

export const TEAL = "#5CF2E0";
export const AMBER = "#FF9A2E";
export const GOLD = "#FFC93C";
export const STONE = "#E9D9C6";
export const FOG = "#8C7FB6";
export const LEAVES = ["#3F8F4A", "#5AA84E", "#2F7A4C", "#7FBF4F", "#4E9A3E"];

export type Piece = "box" | "glow" | "lip" | "glass" | "storey" | "leaf" | "ball" | "trunk" | "panel" | "rack" | "saucer" | "hoop" | "slab" | "curve" | "vault" | "dome";
export interface Bag {
  m: THREE.Matrix4[];
  c: THREE.Color[];
}

/* Pictures, drawn once */
function draw(w: number, h: number, paint: (g: CanvasRenderingContext2D) => void, repeat: [number, number] = [1, 1]) {
  const c = document.createElement("canvas");
  [c.width, c.height] = [w, h];
  paint(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repeat);
  t.anisotropy = 8;
  return t;
}
export const windows = (repeat: number) =>
  draw(1024, 128, (g) => {
    const r = rng(77);
    g.fillStyle = "#17394F";
    g.fillRect(0, 0, 1024, 128);
    for (let i = 0; i < 16; i++) {
      const lit = r() < 0.62;
      const shade = g.createLinearGradient(0, 8, 0, 122);
      if (lit) {
        shade.addColorStop(0, ["#FFE3A1", "#FFD37A", "#FFF0C9"][i % 3]);
        shade.addColorStop(1, "#E58F45");
      } else {
        shade.addColorStop(0, "#5BB6C4");
        shade.addColorStop(1, "#1F5468");
      }
      g.fillStyle = shade;
      g.fillRect(i * 64 + 4, 8, 56, 112);
      if (lit) {
        // Shelves, plants and blinds, so no two rooms look alike.
        g.fillStyle = "#8A5326";
        if (r() < 0.5) g.fillRect(i * 64 + 10, 74, 44, 4);
        g.fillStyle = "#4C7F3F";
        if (r() < 0.5) g.fillRect(i * 64 + 14 + r() * 24, 88, 14, 32);
        g.fillStyle = "#FFF7E0";
        if (r() < 0.4) g.fillRect(i * 64 + 4, 8, 56, 18 + r() * 22);
      }
      g.fillStyle = "#0F2A3C";
      g.fillRect(i * 64 + 31, 8, 2, 112);
    }
  }, [repeat, 1]);
const racks = () =>
  draw(256, 512, (g) => {
    const r = rng(5);
    g.fillStyle = "#0B1828";
    g.fillRect(0, 0, 256, 512);
    for (let y = 0; y < 32; y++)
      for (let x = 0; x < 4; x++) {
        g.fillStyle = y % 8 === 0 ? "#1D3A52" : "#12263A";
        g.fillRect(x * 64 + 4, y * 16 + 2, 56, 12);
        for (let k = 0; k < 7; k++) {
          const roll = r();
          g.fillStyle = roll < 0.42 ? "#46E8E0" : roll < 0.52 ? "#FFC46B" : roll < 0.6 ? "#7CFFB2" : "#173449";
          g.fillRect(x * 64 + 9 + k * 7, y * 16 + 6, 5, 4);
        }
      }
  }, [2, 1]);
const solar = () =>
  draw(256, 256, (g) => {
    const s = g.createLinearGradient(0, 0, 256, 256);
    s.addColorStop(0, "#2B4FB0");
    s.addColorStop(1, "#16286B");
    g.fillStyle = s;
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = "#9FC3FF";
    g.lineWidth = 2;
    for (let i = 0; i <= 8; i++) (g.beginPath(), g.moveTo(i * 32, 0), g.lineTo(i * 32, 256), g.moveTo(0, i * 32), g.lineTo(256, i * 32), g.stroke());
  });
export const paving = () =>
  draw(512, 512, (g) => {
    const r = rng(9);
    g.fillStyle = "#B9A48F";
    g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 4; y++)
      for (let x = -1; x < 4; x++) {
        const v = 208 + Math.floor(r() * 22);
        g.fillStyle = `rgb(${v},${v - 18},${v - 38})`;
        g.fillRect(x * 128 + (y % 2) * 64 + 2, y * 128 + 2, 124, 124);
      }
  });

const setTime = (m: THREE.ShaderMaterial, t: number) => void (m.uniforms.t.value = t);

const skyShader = {
  vertexShader: "varying vec3 p; void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
  fragmentShader: `varying vec3 p;
float n(vec2 q){q=floor(q+.5);vec3 p=fract(vec3(q.xyx)*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float s(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(n(i),n(i+vec2(1.,0.)),f.x),mix(n(i+vec2(0.,1.)),n(i+vec2(1.,1.)),f.x),f.y);}
void main(){vec3 d=normalize(p);float h=d.y;
vec3 low=vec3(.55,.5,.72),glow=vec3(1.,.68,.5),mid=vec3(.72,.52,.8),top=vec3(.17,.3,.74);
vec3 k=h<.1?mix(low,glow,smoothstep(-.03,.1,h)):h<.3?mix(glow,mid,smoothstep(.1,.3,h)):mix(mid,top,smoothstep(.3,.75,h));
vec2 q=d.xz/(max(h,.03)+.22)*2.2;q=mat2(.8,.6,-.6,.8)*q;float c=s(q)*.45+s(q*2.1+7.)*.27+s(q*4.3+3.)*.16+s(q*8.7)*.08+s(q*17.)*.04;
k=mix(k,vec3(1.,.8,.76),smoothstep(.56,.78,c)*smoothstep(.06,.22,h)*.75);
gl_FragColor=vec4(k,1.);}`,
};

/** Low cloud under everything, with the streets lit up beneath it. */
const mistShader = {
  vertexShader: "varying vec2 w; varying float d; void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xz;d=distance(p.xyz,cameraPosition);gl_Position=projectionMatrix*viewMatrix*p;}",
  fragmentShader: `varying vec2 w;varying float d;uniform float t;
float n(vec2 q){q=floor(q+.5);vec3 p=fract(vec3(q.xyx)*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float s(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(n(i),n(i+vec2(1.,0.)),f.x),mix(n(i+vec2(0.,1.)),n(i+vec2(1.,1.)),f.x),f.y);}
void main(){vec2 q=mat2(.8,.6,-.6,.8)*w/26.+t*.02;float c=s(q)*.5+s(q*2.1+5.)*.27+s(q*4.3)*.15+s(q*8.9)*.08;
vec2 a=mod(mat2(.96,.28,-.28,.96)*w,34.)-17.;float road=exp(-min(abs(a.x),abs(a.y))*.55);
vec3 k=mix(vec3(.2,.25,.52),vec3(.95,.76,.82),smoothstep(.36,.68,c));
k+=vec3(1.,.62,.28)*road*.55*(1.-smoothstep(.34,.6,c));
gl_FragColor=vec4(mix(k,vec3(.549,.498,.714),smoothstep(60.,300.,d)),1.);}`,
};


/** A box with soft corners, 1 meter each way. Stretch it to any size. */
const SOFT = (() => {
  const pts: [number, number][] = [];
  const r = 0.2;
  for (const [cx, cy, from] of [[0.3, 0.3, 0], [-0.3, 0.3, 1], [-0.3, -0.3, 2], [0.3, -0.3, 3]] as const)
    for (let i = 0; i <= 5; i++) {
      const a = ((from + i / 5) * Math.PI) / 2;
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
  return pts;
})();
function slab() {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(SOFT.map(([x, y]) => new THREE.Vector2(x, y))), { depth: 1, bevelEnabled: false });
  return g.rotateX(-Math.PI / 2).translate(0, -0.5, 0);
}
/** Just the walls of one, for glass to go on. */
function curve() {
  const [pos, uv, index]: number[][] = [[], [], []];
  let far = 0;
  const ring = [...SOFT, SOFT[0]];
  const whole = ring.reduce((a, p, i) => a + (i ? Math.hypot(p[0] - ring[i - 1][0], p[1] - ring[i - 1][1]) : 0), 0);
  ring.forEach(([x, y], i) => {
    if (i) far += Math.hypot(x - ring[i - 1][0], y - ring[i - 1][1]);
    pos.push(x, -0.5, -y, x, 0.5, -y);
    uv.push(far / whole, 0, far / whole, 1);
    if (i) index.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2, i * 2 + 1, i * 2 - 1);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** Every shape and its paint, made once for the scene that uses them. */
export function usePieces() {
  const kit = useMemo(() => {
    const flat = (g: THREE.BufferGeometry) => g.toNonIndexed();
    const leaf = flat(new THREE.IcosahedronGeometry(1, 1));
    leaf.computeVertexNormals();
    const dish = new THREE.LatheGeometry([[0, -0.62], [0.32, -0.5], [0.7, -0.25], [1, 0], [0.94, 0.12], [0.86, 0.02], [0, 0.02]].map(([x, y]) => new THREE.Vector2(x, y)), 28);
    const cylinder = new THREE.CylinderGeometry(1, 1, 1, 30);
    const box = new THREE.BoxGeometry();
    const paint = (more: THREE.MeshLambertMaterialParameters = {}) => new THREE.MeshLambertMaterial(more);
    const plain = paint();
    const lit = (map: THREE.Texture) => new THREE.MeshBasicMaterial({ map });
    const clear = paint({ color: "#C9FBF4", transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false, emissive: "#3E8F96", emissiveIntensity: 0.5 });
    const glow = new THREE.MeshBasicMaterial({ toneMapped: false });
    const pieces: Record<Piece, [THREE.BufferGeometry, THREE.Material]> = {
      box: [box, plain],
      glow: [box, glow],
      lip: [cylinder, plain],
      glass: [new THREE.CylinderGeometry(1, 1, 1, 30, 1, true), lit(windows(3))],
      storey: [box, lit(windows(1))],
      leaf: [leaf, plain],
      ball: [new THREE.SphereGeometry(1, 10, 8), plain],
      trunk: [new THREE.CylinderGeometry(1, 1, 1, 10), plain],
      panel: [box, paint({ map: solar() })],
      rack: [box, lit(racks())],
      saucer: [dish, paint({ side: THREE.DoubleSide })],
      slab: [slab(), plain],
      curve: [curve(), lit(windows(2))],
      vault: [new THREE.CylinderGeometry(1, 1, 1, 24, 1, true, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2), clear],
      dome: [new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), clear],
      hoop: [new THREE.TorusGeometry(1, 0.035, 6, 36), glow],
    };
    return { pieces, top: paint({ map: paving() }), side: lit(windows(1)) };
  }, []);
  useEffect(
    () => () => {
      for (const [g, m] of Object.values(kit.pieces)) (g.dispose(), (m as THREE.MeshBasicMaterial).map?.dispose(), m.dispose());
      for (const m of [kit.top, kit.side]) (m.map?.dispose(), m.dispose());
    },
    [kit]
  );
  return kit;
}

/** The evening sky, and low cloud under everything when you're up high. */
export function Heavens({ mist = true }: { mist?: boolean }) {
  const sky = useRef<THREE.Group>(null);
  const mat = useMemo(() => new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, ...skyShader }), []);
  const low = useMemo(() => new THREE.ShaderMaterial({ fog: false, uniforms: { t: { value: 0 } }, ...mistShader }), []);
  useEffect(() => () => (mat.dispose(), low.dispose()), [mat, low]);
  useFrame(({ clock, camera }) => {
    setTime(low, clock.elapsedTime);
    sky.current!.position.set(camera.position.x, 0, camera.position.z);
  });
  return (
    <group ref={sky}>
      <mesh material={mat} renderOrder={-1}>
        <sphereGeometry args={[420, 32, 24]} />
      </mesh>
      {mist && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -30, 0]}>
          <circleGeometry args={[400, 32]} />
          <primitive object={low} attach="material" />
        </mesh>
      )}
    </group>
  );
}

export function Stamps({ bag, shape, paint, shade }: { bag: Bag; shape: THREE.BufferGeometry; paint: THREE.Material; /** Throws and catches real shadows. */ shade?: boolean }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const o = mesh.current!;
    bag.m.forEach((m, i) => (o.setMatrixAt(i, m), o.setColorAt(i, bag.c[i])));
    o.instanceMatrix.needsUpdate = true;
    if (o.instanceColor) o.instanceColor.needsUpdate = true;
    o.computeBoundingSphere();
  }, [bag]);
  return <instancedMesh ref={mesh} args={[shape, paint, bag.m.length]} castShadow={shade && !paint.transparent} receiveShadow={shade} />;
}
