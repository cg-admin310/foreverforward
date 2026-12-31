"use client";

// The living ground: land, sea, everything wild on it, clouds, and the light getting out.

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { bake, glow as makeGlow } from "./shade";
import { useLand } from "./land";
import { SHAPES, type Shape } from "./plants";
import { airMaterial, cloudMaterial, cloudPlaces, sparkMaterial, sparks, SPOTS } from "./sky";
import { gemMaterial, ground, groundMaterial, lightSpots, plantings, plantMaterial, plantShadow } from "./terrain";
import type { Grown } from "./planet";
import { seaMaterial } from "./water";

const SUN: [number, number, number] = [3, 5, 4];
/** Too small for anybody to miss their shadows. */
const TINY: Shape[] = ["bush", "grass", "poppy", "stone"];

let shapes: Record<Shape, THREE.BufferGeometry> | null = null;
const wild = () => (shapes ??= Object.fromEntries((Object.keys(SHAPES) as Shape[]).map((k) => [k, SHAPES[k]()])) as Record<Shape, THREE.BufferGeometry>);
let globe: THREE.BufferGeometry | null = null;
const seaBall = () => (globe ??= new THREE.SphereGeometry(1, 180, 110));

function Plants({ kind, spots, material, shadow, aim }: { kind: Shape; aim: () => void; spots: THREE.Matrix4[]; material: THREE.Material; shadow: THREE.Material }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    // A bare planet can have none of these at all.
    const all = ref.current;
    if (!all) return;
    spots.forEach((m, i) => all.setMatrixAt(i, m));
    all.instanceMatrix.needsUpdate = true;
  }, [spots]);
  return spots.length ? <instancedMesh key={spots.length} ref={ref} args={[wild()[kind], undefined, spots.length]} material={material} customDepthMaterial={shadow} castShadow={!TINY.includes(kind)} receiveShadow frustumCulled={false} onBeforeRender={aim} dispose={null} /> : null;
}

const PINK = new THREE.Color("#ffb3da");
/** The little pink clouds that Mind grows. */
function Puffs({ at, dry, material, aim }: { at: THREE.Matrix4[]; dry: number; material: THREE.Material; aim: () => void }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const c = PINK.clone().lerp(new THREE.Color("#8f7a6a"), dry * 0.8);
    at.forEach((m, i) => (ref.current!.setMatrixAt(i, m), ref.current!.setColorAt(i, c)));
    ref.current!.instanceMatrix.needsUpdate = true;
    ref.current!.instanceColor!.needsUpdate = true;
  }, [at, dry]);
  return (
    <instancedMesh key={at.length} ref={ref} args={[undefined, undefined, at.length]} material={material} onBeforeRender={aim} frustumCulled={false} renderOrder={3}>
      <icosahedronGeometry args={[1, 3]} />
    </instancedMesh>
  );
}

export function LushWorld({ life, lush = 0.6, still, sun = SUN, fine = false, hdr = false, joy, grown }: { /** 0 to 1. Read every frame, so it can follow a scroll. */ life: React.RefObject<number>; lush?: number; still?: boolean; /** Which way the main light comes from. */ sun?: [number, number, number]; /** More detail, for computers. */ fine?: boolean; /** There's a finishing pass, so bright things can glow. */ hdr?: boolean; joy?: React.RefObject<number>; /** What learning grew: plants and houses, crystals, and lit windows. */ grown?: Grown }) {
  const { gl, invalidate } = useThree();
  const here = useLand();
  const land = here.once("ground", () => ground(56, here));
  const lights = here.once("lights", () => lightSpots(16, here));
  const kit = useMemo(() => {
    const u = makeGlow();
    return { u, ground: groundMaterial(u, fine), plant: plantMaterial(u), shadow: plantShadow(u), sea: seaMaterial(u, fine), air: airMaterial(u), cloud: cloudMaterial(u, fine), gem: gemMaterial(u), spark: sparkMaterial(u) };
  }, [fine]);
  useEffect(() => () => [kit.ground, kit.plant, kit.shadow, kit.sea, kit.air, kit.cloud, kit.gem, kit.spark].forEach((m) => m.dispose()), [kit]);
  useLayoutEffect(() => {
    const b = bake(gl, land, SPOTS);
    // Shader numbers are changed in place on purpose. React never reads them.
    // eslint-disable-next-line react-hooks/immutability
    kit.u.uMap.value = b.map;
    kit.u.uGi.value = b.gi;
    kit.u.uGlow.value = b.glow;
    kit.u.uCover.value = b.cover;
    kit.u.uFrom.value.copy(here.home);
    kit.u.uShallow.value.set(here.look.shallow);
    kit.u.uDeep.value.set(here.look.deep);
    invalidate();
  }, [gl, kit, land, here, invalidate]);
  const spots = useMemo(() => plantings(lush, here), [lush, here]);
  const dust = useMemo(() => sparks(fine ? 2600 : 900, lights), [fine, lights]);
  useEffect(() => () => dust.dispose(), [dust]);
  const root = useRef<THREE.Group>(null);
  const puffs = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    cloudPlaces().forEach((m, i) => puffs.current!.setMatrixAt(i, m));
    puffs.current!.instanceMatrix.needsUpdate = true;
  }, []);
  // Worked out as each piece is drawn, after everything has finished turning.
  const aim = useCallback(() => {
    const { u } = kit;
    // eslint-disable-next-line react-hooks/immutability
    u.uInv.value.copy(root.current!.matrixWorld).invert();
    u.uSun.value.set(...sun).transformDirection(u.uInv.value);
  }, [kit, sun]);
  useFrame(({ clock, size, viewport }) => {
    const { u } = kit;
    const t = still ? 2 : clock.elapsedTime;
    // eslint-disable-next-line react-hooks/immutability
    u.uTime.value = t;
    u.uLife.value = life.current;
    u.uDry.value = grown?.dry ?? 0;
    u.uHdr.value = hdr ? 2 : 0.8;
    u.uJoy.value = joy?.current ?? 0;
    u.uPx.value = size.height * viewport.dpr;
    // The shadows and reflections have to know where the clouds are now.
    const spin = still ? 0 : t * 0.035;
    u.uSpin.value = spin;
    puffs.current!.rotation.y = spin;
    puffs.current!.visible = life.current > 0.35;
  });
  return (
    <group ref={root}>
      <mesh geometry={land} material={kit.ground} renderOrder={1} onBeforeRender={aim} castShadow receiveShadow dispose={null} />
      {(Object.keys(spots) as Shape[]).map((k) => (
        <Plants key={k} kind={k} spots={spots[k]} material={k === "gem" ? kit.gem : kit.plant} shadow={kit.shadow} aim={aim} />
      ))}
      {grown?.solid && <mesh geometry={grown.solid} material={kit.plant} onBeforeRender={aim} castShadow receiveShadow />}
      {grown?.gems && <mesh geometry={grown.gems} material={kit.gem} customDepthMaterial={kit.shadow} onBeforeRender={aim} castShadow />}
      {grown?.lit && (
        <mesh geometry={grown.lit}>
          <meshBasicMaterial color={hdr ? [2.6, 1.7, 0.6] : "#ffd766"} />
        </mesh>
      )}
      <mesh geometry={seaBall()} material={kit.sea} onBeforeRender={aim} renderOrder={1} dispose={null} />
      <mesh material={kit.air} onBeforeRender={aim} renderOrder={2}>
        <sphereGeometry args={[1.32, 64, 40]} />
      </mesh>
      <instancedMesh ref={puffs} args={[undefined, undefined, SPOTS.length]} material={kit.cloud} onBeforeRender={aim} frustumCulled={false} renderOrder={3}>
        <icosahedronGeometry args={[1, 3]} />
      </instancedMesh>
      {!!grown?.puffs.length && <Puffs at={grown.puffs} dry={grown.dry} material={kit.cloud} aim={aim} />}
      <points geometry={dust} material={kit.spark} renderOrder={4} />
    </group>
  );
}
