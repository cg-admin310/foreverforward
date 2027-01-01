// The three worlds, and everything in them that isn't alive: ground, scenery in
// layers, number and word blocks, counting stones, password doors, springs,
// letters, stars, the star cell and the rocket.

import * as THREE from "three";
import type { Box, Course, WorldId } from "@/lib/lula/little/hop";
import { BLOCK } from "@/lib/lula/little/hop";
import { ball, brick, clay, glow, halo, many, numberTile, painted, part, popFont, rnd, toy, type Studio } from "./kit";

interface Look {
  sky: [top: string, middle: string, low: string];
  fog: [color: string, near: number, far: number];
  top: string;
  side: string;
  trim: string;
  pad: [body: string, top: string];
  ride: string;
  plank: string;
  stone: string;
  door: [slab: string, frame: string];
  liquid: { color: string; glow?: string; power?: number };
  light: { sky: string; ground: string; sun: string; power: number; fill: number };
  sun: [color: string, x: number, y: number, size: number];
  far: string[];
  /** Closer hills, and the dark shapes right in front of the camera. */
  mid: string[];
  front: string[];
  crumble: string;
  /** What floats in the air: color, size, how see-through, and which way it drifts. */
  mote: [color: string, size: number, opacity: number, dx: number, dy: number];
}
export const LOOKS: Record<WorldId, Look> = {
  hills: {
    sky: ["#2F8FEA", "#86D2FF", "#E6F8FF"], fog: ["#A9DCFF", 45, 150], top: "#4FC22E", side: "#B06A2C", trim: "#3FA823", pad: ["#E8963C", "#FFD36A"], ride: "#FF6B5E", plank: "#E7AE62", stone: "#3C56C4",
    door: ["#5B6B8C", "#FFC83D"], liquid: { color: "#1186D8" }, light: { sky: "#CFE9FF", ground: "#5FA843", sun: "#FFF0D0", power: 2.0, fill: 0.62 }, sun: ["#FFF6C9", 30, 26, 26], far: ["#4FAE4A", "#3E9E48", "#63BE55"],
    mid: ["#58B84E", "#49A94A", "#6CC65C"], front: ["#2E8F3A", "#3FA447"], crumble: "#F3E2B8", mote: ["#FFF9C4", 0.16, 0.8, 0.5, 0.15],
  },
  lava: {
    sky: ["#1F0F3A", "#7A2A57", "#FF9B52"], fog: ["#A8483F", 34, 110], top: "#8C7B9C", side: "#4B3A5A", trim: "#A596B4", pad: ["#5A4468", "#FFB347"], ride: "#FFD23F", plank: "#6C5A7C", stone: "#3B2A4E",
    door: ["#3A2C48", "#FF7A2F"], liquid: { color: "#D93A12", glow: "#FF3A08", power: 0.62 }, light: { sky: "#FFC9A3", ground: "#C2402A", sun: "#FFD0A0", power: 1.9, fill: 0.62 }, sun: ["#FFB469", 34, 12, 34], far: ["#3B2248", "#4A2950", "#2E1A3E"],
    mid: ["#553060", "#63386A", "#472752"], front: ["#2B1A38", "#3A2248"], crumble: "#C9B6D9", mote: ["#FF9A3D", 0.17, 0.95, 0.3, 1.7],
  },
  dock: {
    sky: ["#050821", "#181B5A", "#5A3CA6"], fog: ["#2A2470", 40, 130], top: "#4463D9", side: "#242E78", trim: "#5CE1FF", pad: ["#3B2F8F", "#8A5CFF"], ride: "#3CF2C0", plank: "#6D7BEA", stone: "#5A34B8",
    door: ["#2B347F", "#5CE1FF"], liquid: { color: "#221055", glow: "#5B2FD0", power: 0.55 }, light: { sky: "#BFC8FF", ground: "#5B3FC0", sun: "#E8E4FF", power: 1.9, fill: 0.75 }, sun: ["#D9D4FF", 26, 24, 16], far: ["#232A7A", "#2C2F8C", "#1B2066"],
    mid: ["#2F3A9A", "#3A3FB0", "#27308A"], front: ["#1A2166", "#232C80"], crumble: "#AEB9FF", mote: ["#8DEBFF", 0.15, 0.9, -0.25, 0.12],
  },
};

const DEPTH = 5.2;
const round = new THREE.SphereGeometry(1, 24, 16);
const tube = new THREE.CylinderGeometry(1, 1, 1, 20);
const cone = new THREE.ConeGeometry(1, 1, 24);
const pale = () => clay("#FFFFFF");
const shade = (m: THREE.Object3D) => {
  m.traverse((o) => ((o as THREE.Mesh).receiveShadow = true));
  return m;
};

/** Sky, far-off hills, light and the stuff you fall into. Returns what has to move every picture. */
export function backdrop(st: Studio, world: WorldId, length: number) {
  const k = LOOKS[world];
  st.scene.background = painted(8, 256, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, k.sky[0]);
    g.addColorStop(0.55, k.sky[1]);
    g.addColorStop(1, k.sky[2]);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  });
  st.scene.fog = new THREE.Fog(k.fog[0], k.fog[1], k.fog[2]);
  const sun = new THREE.DirectionalLight(k.light.sun, k.light.power);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 12, bottom: -10, near: 1, far: 70 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 3;
  const back = new THREE.DirectionalLight(k.trim, 0.7);
  st.scene.add(new THREE.HemisphereLight(k.light.sky, k.light.ground, k.light.fill), sun, sun.target, back, back.target);

  const disc = halo(k.sun[0], k.sun[3]);
  disc.position.set(k.sun[1], k.sun[2], -70);
  st.scene.add(disc);

  // Far hills, mountains or space stations, a long way back.
  const far = many(world === "lava" ? cone : round, clay("#FFFFFF", { fog: true }), false);
  for (let i = 0, x = -40; x < length + 60; i++, x += 9 + rnd(i, 3) * 9) {
    const size = 7 + rnd(i, 4) * 9, z = -26 - rnd(i, 5) * 26;
    if (world === "lava") far.add([x, size * 0.9 - 9, z], [size * 1.1, size * 2.2, size * 1.1], k.far[i % 3]);
    else if (world === "hills") far.add([x, -9 + rnd(i, 6) * 2, z], [size * 1.6, size * 0.95, size], k.far[i % 3]);
    else far.add([x, -14 + rnd(i, 6) * 3, z], [size * 0.5, size * 2.4, size * 0.5], k.far[i % 3]);
  }
  st.scene.add(far.done());

  // The middle distance: closer mounds, spires or towers, so the world has layers that slide past each other.
  const mid = many(world === "lava" ? cone : world === "dock" ? tube : round, clay("#FFFFFF"), false);
  const windows = many(round, new THREE.MeshBasicMaterial({ toneMapped: false }), false);
  for (let i = 0, x = -30; x < length + 40; i++, x += 6 + rnd(i, 41) * 8) {
    const z = -8.5 - rnd(i, 42) * 7, s = 2.2 + rnd(i, 43) * 2.2;
    if (world === "hills") mid.add([x, -4.6 + rnd(i, 44), z], [s * 2.1, s * 1.35, s * 1.4], k.mid[i % 3]);
    else if (world === "lava") {
      mid.add([x, s * 1.25 - 4.6, z], [s * 0.85, s * 2.7, s * 0.85], k.mid[i % 3]);
      if (i % 3 === 0) windows.add([x + 0.1, -1.6 + s * 0.3, z + s * 0.5], [0.09, 0.5 + s * 0.2, 0.06], "#FF8A3D", [0, 0, 0.3]);
    } else {
      mid.add([x, s - 4.5, z], [s * 0.42, s * 2.4 + 2, s * 0.42], k.mid[i % 3]);
      for (let j = 0; j < 3; j++) windows.add([x, s * 0.5 - 1.4 + j * 0.9, z + s * 0.42], [0.11, 0.16, 0.05], ["#5CE1FF", "#FFD36A", "#FF6BD6"][(i + j) % 3]);
    }
  }
  // Right in front of the camera, down low: dark shapes that rush by.
  const front = many(world === "lava" ? cone : round, clay("#FFFFFF", { fog: false }), false);
  for (let i = 0, x = -12; x < length + 20; i++, x += 5 + rnd(i, 51) * 9) {
    const z = 4.7 + rnd(i, 52) * 1.5, s = 0.8 + rnd(i, 53) * 0.8;
    if (world === "lava") {
      front.add([x, POOL + s * 0.75, z], [s * 0.55, s * 1.7, s * 0.55], k.front[i % 2]);
      front.add([x + s * 0.6, POOL + s * 0.4, z + 0.2], [s * 0.4, s * 1, s * 0.4], k.front[(i + 1) % 2]);
    } else {
      front.add([x, POOL + 0.1, z], [s * 1.5, s * 1.05, s], k.front[i % 2]);
      front.add([x + s * 1.1, POOL, z + 0.3], [s * 0.9, s * 0.7, s * 0.8], k.front[(i + 1) % 2]);
      if (world === "dock") windows.add([x, POOL + 0.1 + s * 1.05, z], 0.09, i % 2 ? "#5CE1FF" : "#FF6BD6");
    }
  }
  st.scene.add(mid.done(), front.done(), windows.done());

  // Things in the air: pollen, sparks from the lava, space dust. They stay around the camera.
  const MOTES = 70;
  const spots = new Float32Array(MOTES * 3);
  const air = new THREE.BufferGeometry();
  air.setAttribute("position", new THREE.BufferAttribute(spots, 3));
  const dot = painted(64, 64, (c, w) => {
    const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    g.addColorStop(0, "#FFFFFF");
    g.addColorStop(0.4, "#FFFFFFAA");
    g.addColorStop(1, "#FFFFFF00");
    c.fillStyle = g;
    c.fillRect(0, 0, w, w);
  });
  const motes = new THREE.Points(air, new THREE.PointsMaterial({ map: dot, color: k.mote[0], size: k.mote[1], transparent: true, opacity: k.mote[2], depthWrite: false, blending: world === "hills" ? THREE.NormalBlending : THREE.AdditiveBlending, fog: false }));
  motes.frustumCulled = false;
  st.scene.add(motes);
  // Butterflies over the hills.
  const flutter = (world === "hills" ? ["#FF8FC0", "#FFD23F", "#FFFFFF", "#7DD3FF"] : []).map((color) => {
    const g = new THREE.Group();
    const wing = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, toneMapped: false });
    const wings = [-1, 1].map((side) => {
      const hinge = new THREE.Group();
      const m = new THREE.Mesh(new THREE.CircleGeometry(0.13, 12), wing);
      m.position.x = side * 0.12;
      m.scale.y = 1.3;
      hinge.add(m);
      g.add(hinge);
      return hinge;
    });
    st.scene.add(g);
    return { g, wings };
  });

  const drift: THREE.Object3D[] = [];
  if (world === "dock") {
    const n = 900, at = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) at.set([-60 + rnd(i, 7) * (length + 120), -6 + rnd(i, 8) * 60, -40 - rnd(i, 9) * 50], i * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(at, 3));
    st.scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: "#FFFFFF", size: 0.35, fog: false, transparent: true, opacity: 0.9 })));
    const planet = ball(toy("#FF8A5C", { roughness: 0.7 }), [length * 0.45, 20, -70], 11);
    const ring = part(new THREE.TorusGeometry(16, 0.9, 12, 60), clay("#FFD9A8", { fog: false }), [length * 0.45, 20, -70], 1, [1.25, 0.3, 0]);
    planet.castShadow = ring.castShadow = false;
    (planet.material as THREE.MeshPhysicalMaterial).fog = false;
    st.scene.add(planet, ring);
  }
  // Clouds, or smoke over the hot rocks.
  if (world !== "dock") {
    const puff = clay(world === "hills" ? "#FFFFFF" : "#5A3350", { fog: false, transparent: true, opacity: world === "hills" ? 0.96 : 0.7 });
    for (let i = 0, x = -30; x < length + 40; i++, x += 10 + rnd(i, 11) * 10) {
      const g = new THREE.Group();
      const n = 3 + Math.floor(rnd(i, 12) * 3);
      for (let j = 0; j < n; j++) {
        const m = new THREE.Mesh(round, puff);
        m.position.set((j - n / 2) * 1.5, rnd(i * 9 + j, 13) * 0.7, 0);
        m.scale.set(1.5 + rnd(i * 7 + j, 14) * 0.9, 1 + rnd(i * 5 + j, 15) * 0.5, 1.2);
        g.add(m);
      }
      g.position.set(x, 8 + rnd(i, 16) * 7, -16 - rnd(i, 17) * 22);
      g.scale.setScalar(1 + rnd(i, 18) * 0.9);
      drift.push(g);
      st.scene.add(g);
    }
  }
  const pool = new THREE.Mesh(
    new THREE.PlaneGeometry(length + 160, 110),
    new THREE.MeshPhysicalMaterial({ color: k.liquid.color, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.2, envMapIntensity: 0.35, emissive: k.liquid.glow ?? "#000000", emissiveIntensity: k.liquid.power ?? 0 }),
  );
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(length / 2, POOL, -20);
  pool.receiveShadow = true;
  st.scene.add(pool);
  const under = new THREE.PointLight(k.liquid.glow ?? k.liquid.color, k.liquid.glow ? 16 : 0, 18, 1.6);
  st.scene.add(under);

  return (dt: number, t: number, x: number, y: number) => {
    sun.target.position.set(x, y, 0);
    sun.position.set(x - 9, y + 19, 12);
    back.target.position.set(x, y, 0);
    back.position.set(x + 8, y + 6, -10);
    under.position.set(x, POOL + 1.2, 1);
    drift.forEach((g, i) => (g.position.x += dt * (0.25 + (i % 3) * 0.12)));
    for (let i = 0; i < MOTES; i++) {
      const speed = 0.3 + rnd(i, 64) * 0.7;
      const across = rnd(i, 61) * 44 + t * k.mote[3] * speed - x, up = rnd(i, 62) * 13 + t * k.mote[4] * speed;
      spots.set([x - 22 + (((across % 44) + 44) % 44), y - 3.5 + (up % 13) + Math.sin(t * 1.3 + i) * 0.3, -5 + rnd(i, 63) * 8], i * 3);
    }
    air.attributes.position.needsUpdate = true;
    flutter.forEach((f, i) => {
      f.g.position.set(x + Math.sin(t * 0.23 + i * 2.1) * 10, y + 2.3 + i * 0.5 + Math.sin(t * 1.1 + i) * 0.7, -1.2 - i * 0.5);
      f.g.rotation.y = Math.cos(t * 0.23 + i * 2.1) > 0 ? 0.5 : -0.5;
      f.wings.forEach((w, n) => (w.rotation.y = (n ? 1 : -1) * Math.sin(t * 17 + i) * 1.1));
    });
    pool.position.y = POOL + Math.sin(t * 1.3) * 0.06;
    if (k.liquid.glow) (pool.material as THREE.MeshPhysicalMaterial).emissiveIntensity = (k.liquid.power ?? 1) * (1 + Math.sin(t * 2.1) * 0.18);
  };
}
/** Where the water, lava or space goo sits. */
export const POOL = -2.7;

/** The ground and everything growing or parked on it. */
export function terrain(course: Course, world: WorldId) {
  const k = LOOKS[world];
  const g = new THREE.Group();
  const topMat = clay(k.top, world === "dock" ? { roughness: 0.45, metalness: 0.25 } : {}), sideMat = clay(k.side);
  const bandMat = clay("#" + new THREE.Color(k.side).multiplyScalar(0.72).getHexString());
  const trim = many(round, world === "dock" ? glow(k.trim, 1.3) : clay(k.trim), false);
  const balls = many(round, pale()), tubes = many(tube, pale()), cones = many(cone, pale()), lights = many(round, new THREE.MeshBasicMaterial({ toneMapped: false }), false);
  /** Keep tall things away from where numbers and signs have to be read. */
  const clear = (x: number) => !course.gates.some((gate) => (gate.type === "pops" ? x > gate.x - 14.5 && x < gate.x + 0.5 : gate.type === "blocks" || gate.type === "words" || gate.type === "boss" ? x > gate.x - 9.8 && x < gate.x + 0.5 : gate.type === "door" ? x > gate.x - 1.6 && x < gate.x + 3 : x > gate.x - 1 && x < gate.x + 0.3)) && Math.abs(x - course.goal[0]) > 2.6;
  let n = 0;
  for (const b of course.boxes.filter((b) => b.kind === "ground")) {
    const tall = b.y - POOL + 3;
    const cap = part(brick(b.w + 0.14, 0.5, DEPTH + 0.2, 0.2), topMat, [b.x + b.w / 2, b.y - 0.25, 0]);
    const under = part(brick(Math.max(0.5, b.w - 0.08), tall, DEPTH, 0.3), sideMat, [b.x + b.w / 2, b.y - 0.35 - tall / 2, 0]);
    cap.receiveShadow = under.receiveShadow = true;
    cap.castShadow = false;
    g.add(cap, under);
    // Bands of darker rock down the cliff.
    for (const [down, thick] of [[1.15, 0.2], [2.05, 0.13], [3.1, 0.24]]) if (b.w > 1) g.add(part(brick(b.w - 0.04, thick, DEPTH + 0.05, 0.06), bandMat, [b.x + b.w / 2, b.y - down, 0]));
    for (let x = b.x + 0.3; x < b.x + b.w - 0.15; x += 0.62) {
      n++;
      if (world === "dock") trim.add([x, b.y - 0.27, DEPTH / 2 + 0.1], [0.09, 0.06, 0.05]);
      else trim.add([x, b.y - 0.46 - rnd(n, 2) * 0.08, DEPTH / 2 + 0.06], [0.33, 0.2 + rnd(n) * 0.16, 0.16]);
    }
    // Scenery along the back, and little things along the front.
    for (let x = b.x + 0.9; x < b.x + b.w - 0.9; x += 1.5 + rnd(n, 21) * 1.6) {
      n++;
      const z = -1.25 - rnd(n, 22) * 1.0, s = 0.75 + rnd(n, 23) * 0.6, what = rnd(n, 24);
      if (world === "hills") {
        if (what < 0.38 && clear(x)) {
          tubes.add([x, b.y + 0.5 * s, z], [0.15 * s, 1 * s, 0.15 * s], "#9A6236");
          const green = ["#3FAE3A", "#58C44A", "#2F9A42"][n % 3];
          balls.add([x, b.y + 1.35 * s, z], [0.78 * s, 0.7 * s, 0.75 * s], green);
          balls.add([x + 0.28 * s, b.y + 1.85 * s, z + 0.1], 0.5 * s, green);
          balls.add([x - 0.3 * s, b.y + 1.75 * s, z - 0.1], 0.44 * s, green);
        } else if (what < 0.62) {
          balls.add([x, b.y + 0.22 * s, z], [0.55 * s, 0.42 * s, 0.5 * s], "#4DB848");
          balls.add([x + 0.4 * s, b.y + 0.16 * s, z + 0.15], [0.36 * s, 0.3 * s, 0.36 * s], "#62C856");
        } else if (what < 0.8) {
          tubes.add([x, b.y + 0.18 * s, z], [0.1 * s, 0.36 * s, 0.1 * s], "#FFF4DC");
          balls.add([x, b.y + 0.38 * s, z], [0.34 * s, 0.22 * s, 0.34 * s], ["#FF5A5F", "#FFB020", "#C86BFF"][n % 3]);
        } else balls.add([x, b.y + 0.12, z], [0.4 * s, 0.24 * s, 0.34 * s], "#B9C2CF");
      } else if (world === "lava") {
        if (what < 0.4 && clear(x)) {
          cones.add([x, b.y + 0.9 * s, z], [0.5 * s, 1.9 * s, 0.5 * s], ["#5A4668", "#6B5578", "#4A3858"][n % 3]);
          cones.add([x + 0.5 * s, b.y + 0.5 * s, z + 0.2], [0.34 * s, 1 * s, 0.34 * s], "#5A4668");
        } else if (what < 0.65) {
          lights.add([x, b.y + 0.28 * s, z], [0.13 * s, 0.36 * s, 0.13 * s], "#FFB347", [0, 0, 0.25]);
          lights.add([x + 0.22 * s, b.y + 0.2 * s, z + 0.1], [0.1 * s, 0.26 * s, 0.1 * s], "#FF7A2F", [0, 0, -0.35]);
          balls.add([x + 0.1, b.y + 0.05, z], [0.42 * s, 0.14, 0.36 * s], "#3D2E4A");
        } else balls.add([x, b.y + 0.16 * s, z], [0.5 * s, 0.32 * s, 0.42 * s], ["#6B5578", "#5A4668"][n % 2]);
      } else {
        if (what < 0.34 && clear(x)) {
          tubes.add([x, b.y + 1.1 * s, z], [0.06, 2.2 * s, 0.06], "#AEB9FF");
          lights.add([x, b.y + 2.25 * s, z], 0.13, ["#5CE1FF", "#FF6BD6", "#B5F03A"][n % 3]);
          tubes.add([x, b.y + 0.1, z], [0.28, 0.2, 0.28], "#5566D6");
        } else if (what < 0.62) {
          tubes.add([x, b.y + 0.3 * s, z], [0.4 * s, 0.6 * s, 0.4 * s], "#6D7BEA");
          lights.add([x, b.y + 0.62 * s, z], [0.3 * s, 0.05, 0.3 * s], "#5CE1FF");
        } else if (what < 0.82) {
          balls.add([x, b.y + 0.45 * s, z], [0.5 * s, 0.5 * s, 0.5 * s], "#8A5CFF");
          tubes.add([x, b.y + 0.45 * s, z], [0.66 * s, 0.05, 0.66 * s], "#FFD36A");
        } else lights.add([x, b.y + 0.07, z], [0.2, 0.05, 0.2], "#FF6BD6");
      }
    }
    for (let x = b.x + 0.6; x < b.x + b.w - 0.5; x += 1.1 + rnd(n, 31) * 2.4) {
      n++;
      if (world === "hills") {
        const z = 2.05 + rnd(n, 32) * 0.3;
        balls.add([x, b.y + 0.04, z], [0.2 + rnd(n, 33) * 0.1, 0.13, 0.16], "#3FA823");
        if (rnd(n, 34) < 0.5) {
          tubes.add([x + 0.22, b.y + 0.12, z], [0.018, 0.24, 0.018], "#3FA823");
          balls.add([x + 0.22, b.y + 0.27, z], 0.075, ["#FFFFFF", "#FFD23F", "#FF8FC0"][n % 3]);
        }
      } else if (world === "lava") balls.add([x, b.y + 0.05, 2.1 + rnd(n, 32) * 0.3], [0.16 + rnd(n, 33) * 0.12, 0.1, 0.14], "#5A4668");
      else lights.add([x, b.y + 0.03, 2.25], [0.1, 0.03, 0.1], n % 2 ? "#5CE1FF" : "#8A5CFF");
    }
  }
  g.add(trim.done(), balls.done(), tubes.done(), cones.done(), lights.done());
  return g;
}

/** A pad, a ride, a bridge plank. `at` is the middle of its top. */
export function slab(b: Box, world: WorldId) {
  const k = LOOKS[world];
  const g = new THREE.Group();
  if (b.kind === "plank") {
    g.add(part(brick(b.w - 0.12, 0.34, 3.4, 0.12), toy(k.plank, { roughness: 0.6, clearcoat: 0.2 }), [0, -0.17, 0]));
    for (const z of [-1.5, 1.5]) g.add(part(brick(b.w + 0.02, 0.2, 0.26, 0.08), toy(k.door[1]), [0, -0.02, z]));
  } else {
    const color = b.kind === "ride" ? k.ride : b.kind === "crumble" ? k.crumble : k.pad[1];
    g.add(part(brick(b.w, 0.2, 2.5, 0.09), toy(color), [0, -0.1, 0]), part(brick(b.w - 0.16, 0.34, 2.3, 0.14), toy(b.kind === "ride" ? "#FFFFFF" : k.pad[0]), [0, -0.33, 0]));
    if (b.kind === "ride") for (const x of [-0.6, 0.6]) g.add(ball(glow("#FFFFFF", 1.4), [x, -0.36, 1.16], 0.08));
    // Cracks, so you can tell it won't hold for long.
    if (b.kind === "crumble")
      for (const [x, z, turn, long] of [[-0.7, 0.2, 0.5, 1.5], [0.2, -0.3, -0.7, 1.9], [0.85, 0.5, 0.3, 1.1], [-0.2, 0.9, 1.3, 0.8]]) {
        const crack = part(brick(0.07, 0.03, long, 0.01), new THREE.MeshBasicMaterial({ color: "#3A2A3F" }), [x, 0.005, z], 1, [0, turn, 0]);
        crack.castShadow = false;
        g.add(crack);
      }
  }
  g.position.set(b.x + b.w / 2, b.y, 0);
  return shade(g);
}

/** A counting stone with its number on the front and on top. */
export function stone(b: Box, value: number, world: WorldId) {
  const k = LOOKS[world];
  const tile = (back: string, wide: number) => toy("#FFFFFF", { map: numberTile(String(value), back, "#FFFFFF", wide), roughness: 0.5 });
  const plain = toy(k.stone);
  const mesh = part(brick(b.w - 0.1, 1.05, 2.3, 0.2), [plain, plain, tile(k.stone, 1), plain, tile(k.stone, 2), plain] as unknown as THREE.Material, [b.x + b.w / 2, b.y - 0.525, 0]);
  mesh.receiveShadow = true;
  const paint = (back: string) => void ((mesh as THREE.Mesh).material = [plain, plain, tile(back, 1), plain, tile(back, 2), plain]);
  return { mesh, right: () => paint("#25B35A"), /** A grown-up asked to see which stones don't fit. */ dull: () => paint("#8E96A8") };
}

export const BLOCK_COLORS = ["#FF5A4F", "#2E86FF", "#FFAE1A"];
/** A block to bump from underneath, with a number or a word on it. Word blocks are wider. */
export function answerBlock(value: number | string, i: number) {
  const word = typeof value === "string";
  const color = BLOCK_COLORS[i % 3];
  const face = toy("#FFFFFF", { map: numberTile(String(value), color, "#FFFFFF", word ? 2 : 1), roughness: 0.35 });
  const rest = word ? toy(color, { roughness: 0.35 }) : face;
  const mesh = part(brick(word ? BLOCK.wide : BLOCK.size, word ? BLOCK.size * 0.8 : BLOCK.size, BLOCK.size, 0.24), (word ? [rest, rest, rest, rest, face, face] : face) as unknown as THREE.Material);
  const tint = (back: string, ink = "#FFFFFF") => {
    face.map?.dispose();
    face.map = numberTile(String(value), back, ink, word ? 2 : 1);
    face.needsUpdate = true;
    if (word) rest.color.set(back);
  };
  return {
    mesh,
    /** Half as wide as it is, for bumping. */
    half: (word ? BLOCK.wide : BLOCK.size) / 2,
    tall: word ? BLOCK.size * 0.8 : BLOCK.size,
    right: () => tint("#25B35A"),
    wrong: () => {
      tint("#8E96A8", "#D7DCE6");
      for (const m of [face, rest]) [m.transparent, m.opacity] = [true, 0.55];
    },
    drop: () => {
      face.map?.dispose();
      face.dispose();
      rest.dispose();
      mesh.geometry.dispose();
    },
  };
}

/** A bubble with a number or a word in it, to pop by jumping into it. */
export function bubble(text: string) {
  const wide = /^\d+$/.test(text) || text.length < 3 ? 1 : 1.7;
  const tex = painted(256 * wide, 256, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#E9FBFF");
    g.addColorStop(0.5, "#9BE7FF");
    g.addColorStop(1, "#5CC4FF");
    c.fillStyle = g;
    c.beginPath();
    c.roundRect(10, 10, w - 20, h - 20, h / 2);
    c.fill();
    c.lineWidth = 12;
    c.strokeStyle = "#FFFFFF";
    c.stroke();
    // A shine, so it reads as a bubble.
    c.fillStyle = "#FFFFFFB0";
    c.beginPath();
    c.ellipse(w * 0.3, h * 0.27, w * 0.13, h * 0.07, -0.4, 0, Math.PI * 2);
    c.fill();
    let size = 124;
    c.font = `700 ${size}px ${popFont()}`;
    while (size > 48 && c.measureText(text).width > w - 84) c.font = `700 ${(size -= 6)}px ${popFont()}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = "#0F1E45";
    c.fillText(text, w / 2, h / 2 + 8);
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.2 * wide, 1.2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
  return { mesh, half: 0.6 * wide };
}

/** A spring. `press` squashes it (below 0) or stretches it (above 0). */
export function spring(b: Box) {
  const g = new THREE.Group(), coil = new THREE.Group();
  const steel = toy("#DDE3F0", { metalness: 0.7, roughness: 0.25 });
  for (let i = 0; i < 3; i++) coil.add(part(new THREE.TorusGeometry(0.4, 0.07, 10, 28), steel, [0, 0.07 + i * 0.14, 0], 1, [Math.PI / 2, 0, 0]));
  const top = new THREE.Group();
  top.add(part(new THREE.CylinderGeometry(0.74, 0.74, 0.16, 36), toy("#FF4D4A")), part(new THREE.CylinderGeometry(0.42, 0.42, 0.17, 36), toy("#FFE45C")));
  coil.position.y = 0.1;
  g.add(part(new THREE.CylinderGeometry(0.6, 0.68, 0.1, 36), toy("#3A4470", { metalness: 0.3 }), [0, 0.05, 0]), coil, top);
  g.position.set(b.x + b.w / 2, b.y, 0.15);
  const press = (k: number) => {
    coil.scale.y = Math.max(0.25, 1 + k * 0.9);
    top.position.y = 0.1 + 0.44 * coil.scale.y + 0.06;
  };
  press(0);
  return { root: shade(g), press };
}

/** One letter of the level's word, on a gold tile that spins. */
export function letter(ch: string) {
  const face = toy("#FFFFFF", { map: numberTile(ch.toUpperCase(), "#8A3FFC"), roughness: 0.3 });
  const edge = toy("#FFD23F", { metalness: 0.45, roughness: 0.3, emissive: "#FF9A00", emissiveIntensity: 0.25 });
  return part(brick(0.8, 0.8, 0.2, 0.09), [edge, edge, edge, edge, face, face] as unknown as THREE.Material);
}

/** A little cloud that gives a ride over a jump, after two falls in the same place. */
export function cloud() {
  const g = new THREE.Group();
  const puff = toy("#FFFFFF", { roughness: 0.6, clearcoat: 0.2 });
  for (const [x, y, z, r] of [[0, 0, 0, 0.5], [-0.5, -0.05, 0.05, 0.38], [0.5, -0.05, -0.05, 0.4], [-0.2, 0.12, 0.25, 0.34], [0.25, 0.1, 0.25, 0.32]]) g.add(ball(puff, [x, y, z], [r * 1.15, r * 0.8, r]));
  g.visible = false;
  return g;
}

/** A star cell: what the ship runs on, and what every level is for. */
export function cell() {
  const g = new THREE.Group();
  const core = part(new THREE.OctahedronGeometry(0.4, 0), new THREE.MeshStandardMaterial({ color: "#C9FBFF", emissive: "#3FE0FF", emissiveIntensity: 1.5, roughness: 0.2, flatShading: true }));
  const shell = part(new THREE.IcosahedronGeometry(0.62, 1), new THREE.MeshPhysicalMaterial({ color: "#BFF6FF", transparent: true, opacity: 0.25, roughness: 0.05, clearcoat: 1, flatShading: true, depthWrite: false }));
  const ring = part(new THREE.TorusGeometry(0.8, 0.055, 10, 48), toy("#FFD23F", { metalness: 0.5, roughness: 0.25 }));
  const light = halo("#7DF9FF", 3);
  light.material.opacity = 0.32;
  shell.castShadow = false;
  g.add(core, shell, ring, light);
  return { root: g, core, ring };
}

const sign = (text: string, back: string, ink: string) =>
  painted(512, 176, (c, w, h) => {
    c.fillStyle = back;
    c.beginPath();
    c.roundRect(6, 6, w - 12, h - 12, 56);
    c.fill();
    c.strokeStyle = ink;
    c.lineWidth = 10;
    c.stroke();
    c.font = `700 92px ${popFont()}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = ink;
    c.fillText(text, w / 2, h / 2 + 6);
  });
/** A thick door that sinks into the ground when the password is right. */
export function door(b: Box, world: WorldId) {
  const k = LOOKS[world];
  const g = new THREE.Group(), slabPart = new THREE.Group();
  const lamp = glow("#FF4D5E", 2.2);
  slabPart.add(part(brick(b.w, 5.6, DEPTH - 0.5, 0.26), toy(k.door[0], { roughness: 0.35, metalness: 0.35 }), [0, 2.8, 0]));
  for (const y of [1, 2.55, 4.1]) slabPart.add(part(brick(b.w + 0.1, 0.22, DEPTH - 0.4, 0.08), toy(k.door[1], { metalness: 0.3 }), [0, y + 0.75, 0]));
  slabPart.add(part(new THREE.CylinderGeometry(0.46, 0.46, 0.16, 40), toy("#101838", { roughness: 0.15, clearcoat: 1 }), [0, 2.55, DEPTH / 2 - 0.2], 1, [Math.PI / 2, 0, 0]));
  slabPart.add(part(new THREE.TorusGeometry(0.47, 0.06, 12, 40), lamp, [0, 2.55, DEPTH / 2 - 0.12]), ball(lamp, [0, 2.55, DEPTH / 2 - 0.1], [0.16, 0.16, 0.06]));
  const frame = toy(k.door[1], { metalness: 0.3 });
  g.add(slabPart, part(brick(0.8, 6.4, 0.7, 0.2), frame, [0, 3.2, -DEPTH / 2 - 0.1]), part(brick(1.1, 0.7, DEPTH + 0.6, 0.25), frame, [0, 6.5, -0.3]), part(brick(1.9, 0.22, DEPTH + 0.3, 0.1), frame, [0, 0.06, 0]));
  const board = (text: string, back: string, ink: string) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 1.13), new THREE.MeshBasicMaterial({ map: sign(text, back, ink), transparent: true, toneMapped: false, fog: false }));
    m.position.set(0, 7.75, DEPTH / 2 + 0.4);
    return m;
  };
  const shut = board("PASSWORD", "#101838EE", "#FFFFFF"), open = board("OPEN", "#0E7A3CEE", "#D9FFE6");
  open.visible = false;
  g.add(shut, open);
  g.position.set(b.x + b.w / 2, b.y - 40, 0);
  shade(g);
  return {
    root: g,
    slab: slabPart,
    sign: shut,
    unlock: () => {
      lamp.color.set("#3DFF8B");
      lamp.emissive.set("#3DFF8B");
      shut.visible = false;
      open.visible = true;
    },
  };
}

let starShape: THREE.BufferGeometry | null = null;
export function star() {
  if (!starShape) {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.145 : 0.32;
      if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      else s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    starShape = new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 5, curveSegments: 4 }).center();
  }
  const m = new THREE.Mesh(starShape, STAR_PAINT);
  m.castShadow = true;
  return m;
}
const STAR_PAINT = new THREE.MeshPhysicalMaterial({ color: "#FFC93A", emissive: "#FF9A00", emissiveIntensity: 0.45, roughness: 0.25, clearcoat: 1, metalness: 0.2 });

/** The way out: a rocket on a pad. */
export function rocket(at: [number, number]) {
  const g = new THREE.Group(), ship = new THREE.Group();
  const shell = toy("#F7F9FF"), red = toy("#FF4D4A"), dark = toy("#1A2250", { roughness: 0.2, clearcoat: 1 });
  const line = [[0.001, 0], [0.5, 0.05], [0.66, 0.7], [0.68, 1.5], [0.6, 2.2], [0.42, 2.8], [0.2, 3.25], [0.001, 3.45]].map(([x, y]) => new THREE.Vector2(x, y));
  const curve = new THREE.SplineCurve(line);
  ship.add(part(new THREE.LatheGeometry(curve.getPoints(40), 48), shell, [0, 0.5, 0]));
  ship.add(part(new THREE.LatheGeometry(new THREE.SplineCurve([[0.585, 2.25], [0.42, 2.8], [0.2, 3.25], [0.001, 3.47]].map(([x, y]) => new THREE.Vector2(x + 0.012, y))).getPoints(24), 48), red, [0, 0.5, 0]));
  ship.add(part(new THREE.TorusGeometry(0.3, 0.075, 16, 40), red, [0, 2.1, 0.6]), ball(toy("#6FD6FF", { roughness: 0.05, clearcoat: 1 }), [0, 2.1, 0.52], [0.27, 0.27, 0.16]));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 2;
    const fin = part(brick(0.16, 1.15, 0.7, 0.07), red, [Math.cos(a) * 0.78, 0.82, Math.sin(a) * 0.78], 1, [0, -a, 0]);
    fin.rotation.set(0, -a + Math.PI / 2, 0);
    ship.add(fin);
  }
  ship.add(part(new THREE.CylinderGeometry(0.34, 0.44, 0.34, 32), dark, [0, 0.36, 0]));
  const flame = new THREE.Group();
  flame.add(part(new THREE.ConeGeometry(0.36, 1.5, 24), new THREE.MeshBasicMaterial({ color: "#FFB020", toneMapped: false }), [0, -0.5, 0], 1, [Math.PI, 0, 0]), part(new THREE.ConeGeometry(0.2, 1, 24), new THREE.MeshBasicMaterial({ color: "#FFF6C9", toneMapped: false }), [0, -0.3, 0], 1, [Math.PI, 0, 0]));
  flame.children.forEach((m) => (m.castShadow = false));
  flame.position.y = 0.2;
  flame.visible = false;
  ship.add(flame);
  const pad = part(new THREE.CylinderGeometry(1.5, 1.7, 0.24, 48), toy("#3A4470", { metalness: 0.3 }), [0, 0.12, 0]);
  pad.receiveShadow = true;
  g.add(ship, pad);
  for (let i = 0; i < 8; i++) g.add(ball(glow(i % 2 ? "#FFC93A" : "#FF4D4A", 1.8), [Math.cos((i / 8) * Math.PI * 2) * 1.52, 0.25, Math.sin((i / 8) * Math.PI * 2) * 1.52], 0.075));
  g.position.set(at[0], at[1], -0.9);
  return { root: g, ship, flame };
}
