"use client";

// Planet Tessel: ground, water, sky, plants and the outpost's buildings.

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { CENTER_DOOR, floorAt, heights, LAKE, road, SCENERY, SEGS, SITES, SIZE, WATER, type Site } from "@/lib/lula/outpost/world";
import { FINDS } from "@/lib/lula/outpost/finds";
import { Sign } from "@/components/lula/sign";

type V3 = [number, number, number];
const Box = ({ at, size, color, glow, rot }: { at: V3; size: V3; color: string; glow?: boolean; rot?: V3 }) => (
  <mesh position={at} rotation={rot}>
    <boxGeometry args={size} />
    {glow ? <meshBasicMaterial color={color} toneMapped={false} /> : <meshLambertMaterial color={color} />}
  </mesh>
);
const Cyl = ({ at, r, h, color, top = r, rot, sides = 20, glow }: { at: V3; r: number; h: number; color: string; top?: number; rot?: V3; sides?: number; glow?: boolean }) => (
  <mesh position={at} rotation={rot}>
    <cylinderGeometry args={[top, r, h, sides]} />
    {glow ? <meshBasicMaterial color={color} toneMapped={false} /> : <meshLambertMaterial color={color} />}
  </mesh>
);
const Dome = ({ at, r, color, clear, squash = 1 }: { at: V3; r: number; color: string; clear?: boolean; squash?: number }) => (
  <mesh position={at} scale={[1, squash, 1]}>
    <sphereGeometry args={[r, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
    {clear ? <meshLambertMaterial color={color} transparent opacity={0.38} side={THREE.DoubleSide} depthWrite={false} /> : <meshLambertMaterial color={color} />}
  </mesh>
);

export function Land() {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(SIZE, SIZE, SEGS, SEGS);
    g.rotateX(-Math.PI / 2);
    const h = heights();
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, h[i]);
    g.computeVertexNormals();
    const n = g.attributes.normal;
    const colors = new Float32Array(p.count * 3);
    const c = new THREE.Color();
    const [moss, meadow, clay, stone, snow, sand, path, pad] = ["#3F9A7E", "#8CBF62", "#D9774C", "#8E6C8F", "#F2F4FF", "#F3D39A", "#F6E3BD", "#D9DEF0"].map((x) => new THREE.Color(x));
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
      const patch = Math.sin(x * 0.045) * Math.cos(z * 0.038) * 0.5 + 0.5;
      c.copy(moss).lerp(meadow, patch);
      c.lerp(clay, THREE.MathUtils.smoothstep(1 - n.getY(i), 0.03, 0.16));
      c.lerp(stone, THREE.MathUtils.smoothstep(y, 24, 46));
      c.lerp(snow, THREE.MathUtils.smoothstep(y, 52, 66));
      c.lerp(sand, 1 - THREE.MathUtils.smoothstep(y, WATER + 0.3, WATER + 2));
      for (const s of SITES) if (Math.hypot(x - s.x, z - s.z) < s.r * 0.72) c.copy(pad);
      if (y > WATER) c.lerp(path, road(x, z) * 0.9);
      c.offsetHSL(0, 0, (((i * 7919) % 97) / 97 - 0.5) * 0.035);
      c.toArray(colors, i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    return g;
  }, []);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <>
      <mesh geometry={geo}>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, WATER, 0]}>
        <circleGeometry args={[340, 48]} />
        <meshLambertMaterial color="#38C6D9" transparent opacity={0.78} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[LAKE.x, WATER + 0.03, LAKE.z]}>
        <ringGeometry args={[18, 18.5, 48]} />
        <meshBasicMaterial color="#C9FBFF" transparent opacity={0.5} />
      </mesh>
    </>
  );
}

/** One draw call for each kind of plant part. */
function Many({ geo, color, spots, glow, tints }: { geo: THREE.BufferGeometry; color?: string; spots: { x: number; y: number; z: number; s: number; turn: number; tint: number }[]; glow?: boolean; tints?: string[] }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    spots.forEach((p, i) => {
      o.position.set(p.x, p.y, p.z);
      o.rotation.y = p.turn;
      o.scale.setScalar(p.s);
      o.updateMatrix();
      ref.current!.setMatrixAt(i, o.matrix);
      if (tints) ref.current!.setColorAt(i, c.set(tints[Math.floor(p.tint * tints.length)]));
    });
    ref.current!.instanceMatrix.needsUpdate = true;
    if (ref.current!.instanceColor) ref.current!.instanceColor.needsUpdate = true;
    ref.current!.computeBoundingSphere();
  }, [spots, tints]);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <instancedMesh ref={ref} args={[geo, undefined, spots.length]}>
      {glow ? <meshBasicMaterial color={color ?? "#FFFFFF"} toneMapped={false} /> : <meshLambertMaterial color={color ?? "#FFFFFF"} flatShading />}
    </instancedMesh>
  );
}
const CAPS = ["#FF8A5C", "#FF6B7A", "#FFC93C", "#F7A6C8"];
const BULBS = ["#8FF5E2", "#FFE08A", "#FF9ECF"];
const ROCKS = ["#B7775C", "#9C6C80", "#C98F62"];
const GEMS = ["#7FE3F0", "#F7B6DA", "#B9F29A"];
export function Plants() {
  const kinds = useMemo(() => [0, 1, 2, 3].map((k) => SCENERY.filter((s) => s.kind === k).map((s) => ({ ...s, y: floorAt(s.x, s.z) - 0.1 }))), []);
  const g = useMemo(() => {
    const at = (x: THREE.BufferGeometry, a: number, b: number, c: number) => x.translate(a, b, c);
    return {
      stalk: at(new THREE.CylinderGeometry(0.05, 0.1, 2.2, 5), 0, 1.1, 0),
      bulb: at(new THREE.SphereGeometry(0.34, 10, 8), 0, 2.4, 0),
      trunk: at(new THREE.CylinderGeometry(0.28, 0.55, 5, 7), 0, 2.5, 0),
      cap: at(new THREE.SphereGeometry(2.6, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.62, 1), 0, 4.6, 0),
      cap2: at(new THREE.SphereGeometry(1.5, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.7, 1), 0.5, 6, 0.2),
      rock: at(new THREE.DodecahedronGeometry(1.3, 0).scale(1.2, 0.8, 1), 0, 0.5, 0),
      gem: at(new THREE.ConeGeometry(0.5, 3, 5), 0, 1.4, 0),
      gem2: at(new THREE.ConeGeometry(0.34, 1.8, 5).rotateZ(-0.5), 0.8, 0.8, 0.2),
    };
  }, []);
  return (
    <>
      <Many geo={g.stalk} color="#2F7F78" spots={kinds[0]} />
      <Many geo={g.bulb} spots={kinds[0]} tints={BULBS} glow />
      <Many geo={g.trunk} color="#EBD6C0" spots={kinds[1]} />
      <Many geo={g.cap} spots={kinds[1]} tints={CAPS} />
      <Many geo={g.cap2} spots={kinds[1]} tints={CAPS} />
      <Many geo={g.rock} spots={kinds[2]} tints={ROCKS} />
      <Many geo={g.gem} spots={kinds[3]} tints={GEMS} />
      <Many geo={g.gem2} spots={kinds[3]} tints={GEMS} />
    </>
  );
}

export function KayaSky() {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        vertexShader: "varying vec3 p; void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: `varying vec3 p;
          float h(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453);}
          void main(){vec3 d=normalize(p);float y=clamp(d.y*1.35+.05,0.,1.);
          vec3 a=vec3(1.,.80,.58),b=vec3(.42,.80,.82),c=vec3(.09,.30,.55);
          vec3 k=y<.32?mix(a,b,y/.32):mix(b,c,(y-.32)/.68);
          vec2 g=floor(vec2(atan(d.x,d.z)*90.,d.y*110.));
          k+=step(.9965,h(g))*smoothstep(.45,.95,y)*.7;
          gl_FragColor=vec4(k,1.);}`,
      }),
    []
  );
  useEffect(() => () => mat.dispose(), [mat]);
  const sky = useRef<THREE.Group>(null);
  // The sky goes where you go, so nobody reaches the edge of it.
  useFrame(({ camera }) => void sky.current?.position.set(camera.position.x, 0, camera.position.z));
  return (
    <group ref={sky}>
      <mesh material={mat}>
        <sphereGeometry args={[900, 32, 20]} />
      </mesh>
      <group position={[-330, 330, -640]} rotation={[0.3, 0.45, 0.32]}>
        <mesh>
          <sphereGeometry args={[105, 40, 28]} />
          <meshBasicMaterial color="#FFB98A" fog={false} toneMapped={false} />
        </mesh>
        <mesh position={[16, 14, 14]}>
          <sphereGeometry args={[98, 40, 28]} />
          <meshBasicMaterial color="#FFD7AC" fog={false} toneMapped={false} />
        </mesh>
        {[[140, 172, "#FFF1D6"], [178, 192, "#F7A6A0"], [198, 226, "#FFE0B8"]].map(([a, b, c]) => (
          <mesh key={a} rotation={[-1.25, 0, 0]}>
            <ringGeometry args={[a as number, b as number, 96]} />
            <meshBasicMaterial color={c as string} side={THREE.DoubleSide} transparent opacity={0.8} fog={false} toneMapped={false} />
          </mesh>
        ))}
      </group>
      {[[420, 300, -430, 30, "#FDF6E8"], [560, 210, 260, 17, "#CFEFF2"]].map(([x, y, z, r, c]) => (
        <mesh key={x} position={[x as number, y as number, z as number]}>
          <sphereGeometry args={[r as number, 24, 18]} />
          <meshBasicMaterial color={c as string} fog={false} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

function Hub() {
  const flag = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => flag.current && (flag.current.rotation.y = Math.sin(clock.elapsedTime * 1.4) * 0.25));
  return (
    <group>
      {/* The Center, seen from outside. */}
      <Dome at={[0, 0, -27]} r={11} color="#F3F6FF" squash={0.95} />
      <mesh position={[0, 0.7, -27]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[11.1, 0.5, 8, 48]} />
        <meshLambertMaterial color="#FFC93C" />
      </mesh>
      <Box at={[0, 2.4, -16.6]} size={[6.4, 4.8, 2.4]} color="#24345F" />
      <Box at={[0, 1.9, -15.36]} size={[4, 3.8, 0.1]} color="#FFE3A3" glow />
      <Sign text="LULA CENTER" width={9} height={1.5} color="#0F1E45" background="#FFC93C" size={0.72} position={[0, 5.7, -15.4]} />
      {/* Homes with roof gardens. */}
      {[[-28, 8, "#FF8A5C"], [28, 8, "#19C3A6"], [-24, 25, "#6F9BFF"], [24, 25, "#FF8FC0"]].map(([x, z, c], i) => {
        const r = i < 2 ? 6 : 4.6;
        return (
          <group key={i} position={[x as number, 0, z as number]}>
            <Cyl at={[0, 1.5, 0]} r={r} h={3} color="#EEF2FC" sides={28} />
            <Dome at={[0, 3, 0]} r={r} color={c as string} squash={0.62} />
            <Box at={[(x as number) < 0 ? r - 0.1 : -r + 0.1, 1.2, 0]} size={[0.4, 2.3, 1.6]} color="#24345F" />
            {[0.7, 2.2, 3.9, 5.4].map((a) => (
              <Box key={a} at={[Math.sin(a) * (r + 0.02), 1.9, Math.cos(a) * (r + 0.02)]} size={[1.1, 0.8, 0.12]} rot={[0, a, 0]} color="#FFE3A3" glow />
            ))}
          </group>
        );
      })}
      {/* The job board. */}
      <Cyl at={[0, 0.25, 0]} r={2.4} h={0.5} color="#24345F" sides={6} />
      <Cyl at={[0, 2.6, 0]} r={0.35} h={5} color="#8B97B8" />
      {[0, 1, 2].map((i) => (
        <group key={i} rotation={[0, (i * Math.PI * 2) / 3, 0]}>
          <Box at={[0, 2.9, 0.9]} size={[3, 1.9, 0.16]} color="#0A1533" />
          <Sign text="JOBS" width={2.7} height={1.5} color="#FFC93C" size={0.72} position={[0, 2.9, 1]} />
        </group>
      ))}
      <Cyl at={[0, 7.5, 0]} r={0.12} h={6} color="#8B97B8" />
      <mesh ref={flag} position={[0, 9.6, 0]}>
        <mesh position={[1.5, 0, 0]}>
          <planeGeometry args={[3, 1.7]} />
          <meshBasicMaterial color="#FFC93C" side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
      </mesh>
      {Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2;
        return (
          <group key={i} position={[Math.sin(a) * 34, 0, Math.cos(a) * 34]}>
            <Cyl at={[0, 1.6, 0]} r={0.09} h={3.2} color="#24345F" sides={8} />
            <Cyl at={[0, 3.3, 0]} r={0.26} h={0.3} color="#FFE3A3" glow sides={10} />
          </group>
        );
      })}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[CENTER_DOOR.x, 0.06, CENTER_DOOR.z]}>
        <ringGeometry args={[1.5, 1.8, 40]} />
        <meshBasicMaterial color="#FFC93C" toneMapped={false} />
      </mesh>
    </group>
  );
}

/** Each job's building. Drawn at the back of its pad, facing the outpost. */
function Building({ s }: { s: Site }) {
  const turn = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!turn.current) return;
    const t = clock.elapsedTime;
    if (s.id === "arm") turn.current.rotation.y = Math.sin(t * 0.5) * 0.9;
    else if (s.id === "drone") turn.current.rotation.y = t * 0.6;
    else turn.current.rotation.y = Math.sin(t * 0.2) * 0.3;
  });
  switch (s.id) {
    case "cable":
      return (
        <>
          <Dome at={[0, 0, 0]} r={7.4} color="#DCE7FF" squash={0.9} />
          <Box at={[0, 1.7, -6.9]} size={[4, 3.4, 1.6]} color="#6F9BFF" />
          <Box at={[0, 1.5, -7.75]} size={[2.4, 3, 0.1]} color="#FFE3A3" glow />
          {[-0.9, 0.9].map((a) => (
            <Box key={a} at={[Math.sin(a) * 6.6, 3, -Math.cos(a) * 6.6]} rot={[0, -a, 0]} size={[2, 1.3, 0.3]} color="#FFE3A3" glow />
          ))}
        </>
      );
    case "printer":
      return (
        <>
          <Box at={[0, 2.6, 0]} size={[12, 5.2, 9]} color="#C4684A" />
          <Box at={[0, 5.5, 0]} size={[12.6, 0.6, 9.6]} color="#24345F" />
          {[-3.6, 3.6].map((x) => (
            <Cyl key={x} at={[x, 7.2, 1.5]} r={0.9} top={0.7} h={3.6} color="#EEF2FC" />
          ))}
          <Box at={[0, 2, -4.56]} size={[7, 3.8, 0.1]} color="#FFC58A" glow />
          <group ref={turn} position={[0, 6.6, -1]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[1.1, 0.4, 8, 12]} />
              <meshLambertMaterial color="#FFC93C" flatShading />
            </mesh>
          </group>
        </>
      );
    case "solar":
      return (
        <>
          <Box at={[0, 1.6, 0]} size={[5, 3.2, 3]} color="#EEF2FC" />
          <Box at={[0, 1.6, -1.56]} size={[3.4, 2, 0.1]} color="#FFC93C" glow />
          {[-24, -16, -8, 8, 16, 24].flatMap((x) =>
            [2, 10].map((z) => (
              <group key={`${x}${z}`} position={[x, 0, z]}>
                <Cyl at={[0, 1, 0]} r={0.16} h={2} color="#8B97B8" sides={8} />
                <Box at={[0, 2.2, 0]} rot={[-0.6, 0, 0]} size={[6.4, 0.16, 4]} color="#EEF2FC" />
                <Box at={[0, 2.31, -0.06]} rot={[-0.6, 0, 0]} size={[6, 0.1, 3.7]} color="#1F3F9A" />
                {[-1.5, 0, 1.5].map((k) => (
                  <Box key={k} at={[k, 2.35, -0.09]} rot={[-0.6, 0, 0]} size={[0.06, 0.1, 3.7]} color="#8FB4FF" />
                ))}
              </group>
            ))
          )}
        </>
      );
    case "aqua":
      return (
        <>
          <Dome at={[0, 0, 0]} r={7.4} color="#C9FBEF" squash={0.85} clear />
          {[-3.6, 0, 3.6].map((x) => (
            <group key={x} position={[x, 0, 0]}>
              <Box at={[0, 0.7, 0]} size={[2, 1.4, 6]} color="#3E9BD6" />
              <Box at={[0, 1.7, 0]} size={[2.1, 0.4, 6]} color="#8A5F43" />
              {[-2.2, -0.8, 0.8, 2.2].map((z) => (
                <mesh key={z} position={[0, 2.2, z]}>
                  <icosahedronGeometry args={[0.75, 1]} />
                  <meshLambertMaterial color="#3FBF63" flatShading />
                </mesh>
              ))}
            </group>
          ))}
          <mesh position={[0, 0.3, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[7.4, 0.3, 8, 40]} />
            <meshLambertMaterial color="#19C3A6" />
          </mesh>
        </>
      );
    case "server":
      return (
        <>
          <Box at={[0, 3, 0]} size={[13, 6, 9]} color="#24345F" />
          <Box at={[0, 6.2, 0]} size={[13.4, 0.4, 9.4]} color="#8FB4FF" />
          {[-5, -3, 3, 5].map((x) => (
            <group key={x}>
              <Box at={[x, 2.8, -4.56]} size={[1.5, 4.6, 0.14]} color="#0A1533" />
              {[1, 1.8, 2.6, 3.4, 4.2].map((y, i) => (
                <Box key={y} at={[x, y, -4.66]} size={[1.1, 0.12, 0.05]} color={i % 2 ? "#5CF2D6" : "#8FB4FF"} glow />
              ))}
            </group>
          ))}
          <Box at={[0, 1.9, -4.56]} size={[2.6, 3.8, 0.14]} color="#DCE7FF" glow />
        </>
      );
    case "ev":
      return (
        <>
          <Box at={[0, 5, 0]} size={[15, 0.5, 9]} color="#C9F23C" />
          {[-6.6, 6.6].map((x) => (
            <Box key={x} at={[x, 2.4, 3]} size={[0.6, 4.8, 0.6]} color="#24345F" />
          ))}
          {[-4.6, 0, 4.6].map((x, i) => (
            <group key={x} position={[x, 0, 0]}>
              <Box at={[0, 1.2, 0.5]} size={[2.6, 1, 4]} color={["#19C3A6", "#FF6B4A", "#FFC93C"][i]} />
              <Box at={[0, 2, 0.9]} size={[2.2, 0.8, 2]} color="#BFE8FF" />
              {[-1.3, 1.3].flatMap((a) => [-0.9, 1.9].map((b) => <Cyl key={`${a}${b}`} at={[a, 0.6, b]} r={0.6} h={0.5} rot={[0, 0, Math.PI / 2]} color="#11141F" sides={14} />))}
              <Box at={[1.9, 1.2, -2.6]} size={[0.7, 2.4, 0.6]} color="#EEF2FC" />
            </group>
          ))}
        </>
      );
    case "dish":
      return (
        <>
          <Cyl at={[0, 2.5, 0]} r={2.6} top={1.6} h={5} color="#EEF2FC" />
          <group ref={turn} position={[0, 7.4, 0]}>
            <mesh rotation={[-0.75, 0, 0]}>
              <sphereGeometry args={[6, 32, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
              <meshLambertMaterial color="#F3F6FF" side={THREE.DoubleSide} />
            </mesh>
            <Cyl at={[0, 1.8, -1.7]} r={0.1} h={5} rot={[-0.75, 0, 0]} color="#FF6B4A" sides={8} />
          </group>
        </>
      );
    case "arm":
      return (
        <>
          <Box at={[0, 0.4, 0]} size={[13, 0.8, 9]} color="#24345F" />
          <Box at={[0, 1.2, 3.4]} size={[12, 0.8, 1.8]} color="#46588C" />
          {[-4, 0, 4].map((x, i) => (
            <Box key={x} at={[x, 2.1, 3.4]} size={[1.2, 1, 1.2]} color={["#FFC93C", "#19C3A6", "#FF8A5C"][i]} />
          ))}
          <group ref={turn} position={[0, 0.8, 0]}>
            <Cyl at={[0, 0.7, 0]} r={1.5} h={1.4} color="#EEF2FC" />
            <Box at={[0, 3.6, -0.5]} rot={[0.25, 0, 0]} size={[1.1, 5, 1.1]} color="#FF8FC0" />
            <Box at={[0, 6.4, 1.2]} rot={[1.25, 0, 0]} size={[0.9, 4.6, 0.9]} color="#FF8FC0" />
            <Box at={[0, 6.6, 3.7]} size={[1.4, 1.2, 0.8]} color="#FFC93C" />
          </group>
        </>
      );
    case "panel":
      return (
        <>
          <Box at={[0, 2.8, 0]} size={[11, 5.6, 8]} color="#D9DEF0" />
          <Box at={[0, 5.9, 0]} size={[11.6, 0.6, 8.6]} color="#FF6B4A" />
          <Box at={[0, 2, -4.06]} size={[2.6, 4, 0.12]} color="#24345F" />
          {[-3.6, 3.6].map((x) => (
            <group key={x}>
              <Box at={[x, 2.6, -4.06]} size={[2.2, 2.8, 0.12]} color="#8B97B8" />
              <mesh position={[x, 2.7, -4.2]}>
                <coneGeometry args={[0.7, 1.3, 3]} />
                <meshBasicMaterial color="#FFC93C" toneMapped={false} />
              </mesh>
            </group>
          ))}
          {[-7.6, 7.6].map((x) => (
            <group key={x}>
              <Cyl at={[x, 5, 0]} r={0.25} h={10} color="#24345F" sides={8} />
              <Box at={[x, 9, 0]} size={[0.3, 0.3, 4]} color="#24345F" />
            </group>
          ))}
        </>
      );
    default:
      return (
        <>
          <Cyl at={[0, 4, 0]} r={2.4} top={1.7} h={8} color="#EEF2FC" />
          <Cyl at={[0, 8.2, 0]} r={6.4} h={0.5} color="#B79CFF" sides={28} />
          <group ref={turn} position={[0, 12, 0]}>
            {[0, 1, 2].map((i) => (
              <group key={i} position={[Math.sin(i * 2.1) * 6, Math.sin(i * 1.7) * 1.4, Math.cos(i * 2.1) * 6]}>
                <Box at={[0, 0, 0]} size={[1.2, 0.5, 1.2]} color="#F3F6FF" />
                <Box at={[0, 0.35, 0]} size={[2.8, 0.06, 0.2]} color="#FF8FC0" />
                <Box at={[0, 0.35, 0]} size={[0.2, 0.06, 2.8]} color="#FFC93C" />
              </group>
            ))}
          </group>
        </>
      );
  }
}

export function Buildings() {
  return (
    <>
      <Hub />
      {SITES.filter((s) => s.id !== "hub").map((s) => (
        <group key={s.id} position={[s.x, s.y, s.z]} rotation={[0, Math.atan2(s.x, s.z), 0]}>
          <group position={[0, 0, 9]}>
            <Building s={s} />
          </group>
          <group position={[-7.5, 0, -6]} rotation={[0, Math.PI, 0]}>
            {[-2.6, 2.6].map((x) => (
              <Cyl key={x} at={[x, 1.3, 0]} r={0.09} h={2.6} color="#24345F" sides={8} />
            ))}
            <Sign text={s.name.toUpperCase()} width={6} height={1.1} color="#0F1E45" background={s.color} size={0.6} position={[0, 2.6, 0.06]} />
          </group>
        </group>
      ))}
    </>
  );
}

export function FindLights({ seen }: { seen: string[] }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => g.current?.children.forEach((c, i) => ((c.children[0].position.y = 1.5 + Math.sin(clock.elapsedTime * 2 + i) * 0.2), (c.children[0].rotation.y += 0.02))));
  return (
    <group ref={g}>
      {FINDS.filter((f) => !seen.includes(`f:${f.id}`)).map((f) => (
        <group key={f.id} position={[f.x, Math.max(WATER, floorAt(f.x, f.z)), f.z]}>
          <mesh>
            <octahedronGeometry args={[0.6, 0]} />
            <meshBasicMaterial color="#5CF2D6" toneMapped={false} />
          </mesh>
          <mesh position={[0, 11, 0]}>
            <cylinderGeometry args={[0.12, 0.12, 20, 8, 1, true]} />
            <meshBasicMaterial color="#5CF2D6" transparent opacity={0.4} depthWrite={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
