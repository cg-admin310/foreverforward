// Folded paper for the Full Sync world.

import * as THREE from "three";

/** A folded paper fan, like the one on the "Make a paper fan" card. */
export function paperFan(folds = 14) {
  const at: number[] = [];
  const span = 2.5;
  for (let i = 0; i < folds; i++) {
    const [a, b] = [i, i + 1].map((k) => -span / 2 + (span * k) / folds);
    const [za, zb] = i % 2 ? [0.07, -0.07] : [-0.07, 0.07];
    at.push(0, 0, 0, Math.sin(b), Math.cos(b), zb, Math.sin(a), Math.cos(a), za);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
  g.computeVertexNormals();
  return g;
}
export function paperPlane() {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 1, -0.7, 0.12, -0.8, -0.1, 0, -0.8, 0, 0, 1, 0.1, 0, -0.8, 0.7, 0.12, -0.8, 0, 0, 1, -0.1, 0, -0.8, 0, -0.34, -0.8, 0, 0, 1, 0, -0.34, -0.8, 0.1, 0, -0.8], 3));
  g.computeVertexNormals();
  return g;
}
