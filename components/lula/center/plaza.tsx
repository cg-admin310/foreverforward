"use client";

// Outside: the plaza, the sky and the four buildings.

import { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { TOPS } from "@/lib/lula/catalog";
import { health } from "@/lib/lula/planet";
import { useLula } from "@/lib/lula/progress";
import { BENCHES, TREES } from "@/lib/lula/world";
import { Planet } from "@/components/lula/planet/planet";
import { Sign } from "@/components/lula/sign";
import { Box, DOUBLE, type V3 } from "./build";

/** The middle of the plaza: your own planet, just as it's doing today. */
function Fountain() {
  const { land, points, credits, learned } = useLula();
  const [now] = useState(() => Date.now());
  return (
    <group>
      <mesh position={[0, 0.25, 0]}>
        <cylinderGeometry args={[3, 3.3, 0.5, 40]} />
        <meshLambertMaterial color="#F3F5FA" />
      </mesh>
      <group position={[0, 3.9, 0]} scale={1.75}>
        <Planet seed={land} points={points} credits={credits} health={health(learned, now)} sun={[-18, 26, 14]} />
      </group>
    </group>
  );
}

function Grounds() {
  const bulbs = useMemo(() => {
    const out: V3[] = [];
    for (let k = 0; k < 4; k++) {
      const a = Math.PI / 4 + (k * Math.PI) / 2;
      const b = a + Math.PI / 2;
      for (let i = 0; i < 18; i++) {
        const t = i / 18;
        out.push([(Math.sin(a) * (1 - t) + Math.sin(b) * t) * 24, 9 - Math.sin(t * Math.PI) * 2.2, (Math.cos(a) * (1 - t) + Math.cos(b) * t) * 24]);
      }
    }
    return out;
  }, []);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[110, 48]} />
        <meshLambertMaterial color="#2C6E5C" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
        <circleGeometry args={[24, 64]} />
        <meshLambertMaterial color="#8E97C4" />
      </mesh>
      {[[9, 9.4, "#FFC93C"], [14, 14.3, "#C4CEE8"], [23.4, 24, "#5F6AA3"]].map(([a, b, c]) => (
        <mesh key={a} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
          <ringGeometry args={[a as number, b as number, 72]} />
          <meshLambertMaterial color={c as string} />
        </mesh>
      ))}
      {TREES.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 1.5, 0]}>
            <cylinderGeometry args={[0.22, 0.32, 3, 7]} />
            <meshLambertMaterial color="#5B3E33" />
          </mesh>
          {[[0, 4, 0, 1.9], [0.9, 3.4, 0.4, 1.2], [-0.8, 3.5, -0.5, 1.3]].map(([a, b, c, r], k) => (
            <mesh key={k} position={[a, b, c]}>
              <icosahedronGeometry args={[r, 1]} />
              <meshLambertMaterial color={(i + k) % 3 ? "#7D5CC6" : "#9474D8"} flatShading />
            </mesh>
          ))}
        </group>
      ))}
      {BENCHES.map(([x, z, r], i) => (
        <group key={i} position={[x, 0, z]} rotation={[0, r, 0]}>
          <Box at={[0, 0.5, 0]} size={[2.6, 0.14, 0.8]} color="#FFC93C" />
          <Box at={[-1, 0.22, 0]} size={[0.15, 0.45, 0.7]} color="#0F1E45" />
          <Box at={[1, 0.22, 0]} size={[0.15, 0.45, 0.7]} color="#0F1E45" />
        </group>
      ))}
      {[0, 1, 2, 3].map((k) => {
        const a = Math.PI / 4 + (k * Math.PI) / 2;
        return <Box key={k} at={[Math.sin(a) * 24, 4.5, Math.cos(a) * 24]} size={[0.22, 9, 0.22]} color="#0F1E45" />;
      })}
      {bulbs.map((p, i) => (
        <mesh key={i} position={p}>
          <sphereGeometry args={[0.16, 8, 6]} />
          <meshBasicMaterial color="#FFE3A3" toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

/** The front of each building is at z = 0 here, facing +z. */
const Entry = ({ color, frame }: { color: string; frame: string }) => (
  <group>
    <Box at={[0, 2.2, 0.1]} size={[6.6, 4.4, 0.5]} color={frame} />
    <Box at={[0, 2, 0.32]} size={[5.6, 4, 0.12]} color={color} glow />
    {[-1.4, 0, 1.4].map((x) => (
      <Box key={x} at={[x, 2, 0.4]} size={[0.09, 4, 0.06]} color={frame} />
    ))}
  </group>
);
function TheaterFront() {
  return (
    <group>
      <Box at={[0, 7, -6]} size={[28, 14, 12]} color="#8E2A41" />
      <Box at={[0, 14.1, -6]} size={[29, 0.6, 13]} color="#5E1A2C" />
      {[-11, 11].map((x) => (
        <Box key={x} at={[x, 7, 0.5]} size={[2.4, 14, 1]} color="#A8324D" />
      ))}
      <Entry color="#FFD98A" frame="#4A1526" />
      <Box at={[0, 5.6, 1.6]} size={[15, 1.9, 3.4]} color="#FFF6DC" />
      <Sign text="FOUR SCREENS, ALWAYS ON" width={13.6} height={1.2} size={0.62} position={[0, 5.6, 3.32]} />
      {Array.from({ length: 24 }, (_, i) => (
        <mesh key={i} position={[-7.2 + i * 0.626, 4.55, 3.32]}>
          <sphereGeometry args={[0.12, 8, 6]} />
          <meshBasicMaterial color={i % 2 ? "#FFC93C" : "#FFFFFF"} toneMapped={false} />
        </mesh>
      ))}
      <Sign text="THEATER" width={16} height={3} color="#FFC93C" size={0.9} position={[0, 10.2, 0.6]} />
    </group>
  );
}
function ArcadeFront() {
  return (
    <group>
      <Box at={[0, 5.5, -6]} size={[26, 11, 12]} color="#24407F" />
      {[1.2, 2.2, 3.2].map((k, i) => (
        <Box key={k} at={[0, 11.2 - k * 0.62, 0.06]} size={[26, 0.16, 0.12]} color={["#FF6B4A", "#FFC93C", "#5CF2D6"][i]} glow />
      ))}
      {[-9, 9].map((x) => (
        <Box key={x} at={[x, 4, 0.1]} size={[5, 5, 0.2]} color="#101E4A" />
      ))}
      {[-9, 9].flatMap((x) =>
        [0, 1, 2, 3, 4, 5, 6, 7].map((i) => <Box key={`${x}${i}`} at={[x - 1.5 + (i % 4), 5 - Math.floor(i / 4) * 1.8 + (i % 2) * 0.4, 0.24]} size={[0.6, 0.6, 0.1]} color={["#5CF2D6", "#FF8FC0", "#FFC93C", "#FF6B4A"][(i + (x > 0 ? 1 : 0)) % 4]} glow />)
      )}
      <Entry color="#8FF5E2" frame="#0F1E45" />
      <Sign text="ARCADE" width={13} height={2.8} color="#FFFFFF" size={0.92} position={[0, 7, 0.4]} />
      <group position={[0, 11, -5]}>
        <Box at={[0, 0.5, 0]} size={[5, 1, 5]} color="#0F1E45" />
        <mesh position={[0, 2.4, 0]} rotation={[0, 0, -0.25]}>
          <cylinderGeometry args={[0.28, 0.34, 3.4, 14]} />
          <meshLambertMaterial color="#C4CEE8" />
        </mesh>
        <mesh position={[0.45, 4.4, 0]}>
          <sphereGeometry args={[1.05, 24, 18]} />
          <meshLambertMaterial color="#FF4B3A" />
        </mesh>
      </group>
    </group>
  );
}
function MallFront() {
  return (
    <group>
      <Box at={[0, 6, -6]} size={[28, 12, 12]} color="#19A78E" />
      <Box at={[0, 12.1, -6]} size={[29, 0.5, 13]} color="#F3F5FA" />
      {[-9, 9].map((x, s) => (
        <group key={x} position={[x, 0, 0]}>
          <Box at={[0, 2.4, 0.06]} size={[7.4, 4.2, 0.2]} color="#0F1E45" />
          <Box at={[0, 2.4, 0.18]} size={[6.8, 3.7, 0.1]} color="#DDF3FF" glow />
          {[-2, 0, 2].map((k, i) => (
            <group key={k} position={[k, 0.7, 0.45]}>
              <mesh position={[0, 1.45, 0]}>
                <capsuleGeometry args={[0.36, 0.6, 4, 12]} />
                <meshLambertMaterial color={TOPS[(i + s * 3 + 1) % TOPS.length].color} />
              </mesh>
              <Box at={[0, 0.5, 0]} size={[0.1, 1, 0.1]} color="#0F1E45" />
              <Box at={[0, 0, 0]} size={[0.8, 0.1, 0.5]} color="#0F1E45" />
            </group>
          ))}
        </group>
      ))}
      <Entry color="#FFFFFF" frame="#0F1E45" />
      <Sign text="THE MALL" width={14} height={2.6} color="#FFFFFF" size={0.92} position={[0, 8.6, 0.1]} />
      <Sign text="and the Reward Center" width={9} height={1} color="#0F1E45" size={0.8} position={[0, 6.4, 0.1]} />
    </group>
  );
}
function MuseumFront() {
  const roof = useMemo(() => new THREE.Shape([new THREE.Vector2(-13.6, 0), new THREE.Vector2(13.6, 0), new THREE.Vector2(0, 3.6)]), []);
  return (
    <group>
      <Box at={[0, 4.6, -6]} size={[26, 9.2, 12]} color="#F3F5FA" />
      <Box at={[0, 9.4, -5.4]} size={[27.2, 0.7, 13.4]} color="#DDE4F4" />
      <mesh position={[0, 9.7, 0.4]}>
        <extrudeGeometry args={[roof, { depth: 0.8, bevelEnabled: false }]} />
        <meshLambertMaterial color="#C9D5EE" />
      </mesh>
      {[-11.4, -7.6, -4.4, 4.4, 7.6, 11.4].map((x) => (
        <mesh key={x} position={[x, 4.6, 0.8]}>
          <cylinderGeometry args={[0.5, 0.58, 9, 18]} />
          <meshLambertMaterial color="#FFFFFF" />
        </mesh>
      ))}
      <Box at={[0, 0.09, 1.2]} size={[24, 0.18, 2.4]} color="#DDE4F4" />
      <Entry color="#FFE9C4" frame="#24407F" />
      <Sign text="MUSEUM" width={7.6} height={1.7} color="#0F1E45" size={0.9} position={[0, 6.4, 0.12]} />
    </group>
  );
}

/** Where Skyline Run starts: a gate, and the boost arrows from the course. */
function StartGate() {
  return (
    <group position={[9.5, 0, -1.5]} rotation={[0, -0.75, 0]}>
      {[-2.5, 2.5].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <Box at={[0, 2.1, 0]} size={[0.5, 4.2, 0.5]} color="#0F1E45" />
          <Box at={[0, 2.1, 0.27]} size={[0.16, 4, 0.05]} color="#5CF2E0" glow />
        </group>
      ))}
      <Box at={[0, 4.5, 0]} size={[5.9, 1.1, 0.6]} color="#0F1E45" />
      <Sign text="SKYLINE RUN" width={5.4} height={0.9} color="#FFC93C" size={0.72} position={[0, 4.5, 0.32]} />
      {[0, 1, 2].flatMap((k) => [-1, 1].map((d) => (
        <mesh key={`${k}${d}`} position={[d * 0.42, 0.03, 1 - k * 0.85]} rotation={[0, d * -0.65, 0]}>
          <boxGeometry args={[1.1, 0.03, 0.24]} />
          <meshBasicMaterial color="#5CF2E0" toneMapped={false} />
        </mesh>
      )))}
    </group>
  );
}

/** The town around the plaza: what you see once you're over the roofs. */
function City() {
  const { towers, windows } = useMemo(() => {
    const at = (n: number) => {
      const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
      return v - Math.floor(v);
    };
    const towers: { m: THREE.Matrix4; c: THREE.Color }[] = [];
    const windows: { m: THREE.Matrix4; c: THREE.Color }[] = [];
    const face = new THREE.Object3D();
    const walls = ["#33418A", "#4A3F8F", "#28356F", "#5B4694", "#3B5290"];
    const lights = ["#FFD879", "#FFC93C", "#9FE8D6", "#FFB38A"];
    let n = 0;
    // Three rings, short in front and tall behind.
    for (const [r, count, low, high] of [[66, 30, 4, 8], [80, 34, 7, 13], [96, 40, 10, 19]]) {
      for (let i = 0; i < count; i++) {
        n++;
        const a = ((i + at(n) * 0.45) / count) * Math.PI * 2;
        const w = 6 + at(n + 0.3) * 4.5;
        const h = low + at(n + 0.6) * (high - low);
        face.position.set(Math.sin(a) * r, h / 2, Math.cos(a) * r);
        face.rotation.set(0, a, 0);
        face.scale.set(w, h, w);
        face.updateMatrix();
        towers.push({ m: face.matrix.clone(), c: new THREE.Color(walls[n % walls.length]) });
        const cols = Math.floor(w / 1.7);
        for (let y = 1.6; y < h - 0.9; y += 1.8)
          for (let k = 0; k < cols; k++) {
            if (at(n * 9.7 + y * 3.1 + k * 17.3) < 0.45) continue;
            const x = (k - (cols - 1) / 2) * 1.6;
            const d = r - w / 2 - 0.06;
            face.position.set(Math.sin(a) * d + Math.cos(a) * x, y, Math.cos(a) * d - Math.sin(a) * x);
            face.rotation.set(0, a + Math.PI, 0);
            face.scale.set(0.8, 0.95, 1);
            face.updateMatrix();
            windows.push({ m: face.matrix.clone(), c: new THREE.Color(lights[Math.floor(at(n + k + y) * lights.length)]) });
          }
      }
    }
    return { towers, windows };
  }, []);
  const fill = (list: { m: THREE.Matrix4; c: THREE.Color }[]) => (mesh: THREE.InstancedMesh | null) => {
    if (!mesh) return;
    list.forEach((o, i) => {
      mesh.setMatrixAt(i, o.m);
      mesh.setColorAt(i, o.c);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  };
  return (
    <group>
      <instancedMesh ref={fill(towers)} args={[undefined, undefined, towers.length]} frustumCulled={false}>
        <boxGeometry />
        <meshLambertMaterial />
      </instancedMesh>
      <instancedMesh ref={fill(windows)} args={[undefined, undefined, windows.length]} frustumCulled={false}>
        <planeGeometry />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
    </group>
  );
}

export const Sky = ({ top = [0.09, 0.15, 0.4] }: { top?: V3 }) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        vertexShader: "varying vec3 p; void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: `varying vec3 p; void main(){float h=clamp(normalize(p).y*1.7+.06,0.,1.);vec3 a=vec3(1.,.56,.36),b=vec3(.55,.33,.62),c=vec3(${top.map((v) => v.toFixed(3)).join(",")});vec3 k=h<.3?mix(a,b,h/.3):mix(b,c,(h-.3)/.7);gl_FragColor=vec4(k,1.);}`,
      }),
    [top]
  );
  useEffect(() => () => mat.dispose(), [mat]);
  return (
    <mesh material={mat}>
      <sphereGeometry args={[180, 32, 20]} />
    </mesh>
  );
};

export function Plaza() {
  return (
    <>
      <Sky />
      <hemisphereLight args={["#D9D2FF", "#4B4A7C", 2.1]} />
      <directionalLight position={[-18, 26, 14]} intensity={1.7} color="#FFD2A6" />
      <Grounds />
      <City />
      <Fountain />
      <StartGate />
      <group position={[0, 0, -24]}>
        <TheaterFront />
      </group>
      <group position={[24, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <ArcadeFront />
      </group>
      <group position={[0, 0, 24]} rotation={[0, Math.PI, 0]}>
        <MallFront />
      </group>
      <group position={[-24, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
        <MuseumFront />
      </group>
    </>
  );
}
