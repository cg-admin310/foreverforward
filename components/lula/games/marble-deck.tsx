"use client";

// Marble Deck: tip the board, roll the marble to the way out, and don't drop it down a hole.

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { DECKS, deck } from "@/lib/lula/games/marble";
import { sfx } from "@/lib/lula/sound";
import { useCanDraw } from "../stage-box";
import { heldKeys, stage, stars, useStick } from "./stage3d";
import type { GameProps } from "./types";

const MARBLES = 5;
const R = 0.3;
const PUSH = 10;
const clamp = (v: number) => Math.max(-1, Math.min(1, v));

export default function MarbleDeck({ onDone }: GameProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { on, ring, vec: stick } = useStick();
  const [hud, setHud] = useState({ deck: 1, gems: 0, left: MARBLES, score: 0 });
  const done = useRef(onDone);
  useEffect(() => void (done.current = onDone));
  const can = useCanDraw();
  // On a phone, the phone can be the board: lean it and the marble rolls.
  const lean = useRef<[number, number]>([0, 0]);
  const [tilt, setTilt] = useState<"off" | "on" | "no">("off");
  const [canTilt, setCanTilt] = useState(false);
  useEffect(() => setCanTilt("DeviceOrientationEvent" in window && matchMedia("(pointer: coarse)").matches), []);
  useEffect(() => {
    if (tilt !== "on") return;
    const at = lean.current;
    let level: [number, number] | null = null;
    const move = (e: DeviceOrientationEvent) => {
      if (e.beta === null || e.gamma === null) return;
      // However the phone is turned, "right" is the right of the screen.
      const turned = screen.orientation?.angle ?? 0;
      const [x, z] = turned === 90 ? [e.beta, -e.gamma] : turned === 270 ? [-e.beta, e.gamma] : turned === 180 ? [-e.gamma, -e.beta] : [e.gamma, e.beta];
      // Level is however they were holding it when they turned this on.
      level ??= [x, z];
      at[0] = clamp((x - level[0]) / 22);
      at[1] = clamp((z - level[1]) / 22);
    };
    window.addEventListener("deviceorientation", move);
    return () => {
      window.removeEventListener("deviceorientation", move);
      at[0] = at[1] = 0;
    };
  }, [tilt]);
  async function askTilt() {
    if (tilt === "on") return setTilt("off");
    // iPhones ask before a page may read how the phone is held.
    const sensor = DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> };
    const ok = sensor.requestPermission ? await sensor.requestPermission().then((r) => r === "granted", () => false) : true;
    setTilt(ok ? "on" : "no");
  }

  useEffect(() => {
    if (!can) return;
    const keys = heldKeys();
    let d = deck(0);
    let board = new THREE.Group();
    let gems: { mesh: THREE.Mesh; x: number; z: number; got: boolean }[] = [];
    let ring3 = new THREE.Mesh();
    let [n, x, z, vx, vz, tx, tz] = [0, 0, 0, 0, 0, 0, 0];
    let [fall, won, left, score, got, cleared, secs, tick, over] = [0, 0, MARBLES, 0, 0, 0, 0, 0, false];
    const X = (c: number) => c - (d.w - 1) / 2;
    const Z = (r: number) => r - (d.h - 1) / 2;
    const under = (px: number, pz: number) => d.at(Math.round(px + (d.w - 1) / 2), Math.round(pz + (d.h - 1) / 2));
    const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(R, 1), new THREE.MeshStandardMaterial({ color: "#FFF6DC", flatShading: true, roughness: 0.35 }));
    const spin = new THREE.Quaternion();
    const axis = new THREE.Vector3();
    const m = new THREE.Matrix4();

    const st = stage(canvas.current!, { sky: "#0F1E45" }, (dt, t) => {
      const b = Math.max(1.1, st.back(1.12));
      st.camera.position.set(0, 10.5 * b, 7 * b);
      st.camera.lookAt(0, 0, 0.5);
      ring3.scale.setScalar(1 + Math.sin(t * 4) * 0.12);
      for (const g of gems) {
        g.mesh.rotation.y = t * 2;
        g.mesh.position.y = 0.5 + Math.sin(t * 3 + g.x) * 0.08;
      }
      if (over) return;
      const [kx, kz] = keys.arrows();
      tx += (clamp(kx + stick.current[0] + lean.current[0]) - tx) * Math.min(1, dt * 7);
      tz += (clamp(kz + stick.current[1] + lean.current[1]) - tz) * Math.min(1, dt * 7);
      board.rotation.set(tz * 0.2, 0, -tx * 0.2);

      if (won > 0) {
        won -= dt;
        ball.scale.setScalar(Math.max(0.01, won / 0.8));
        if (won <= 0) {
          if (++n >= DECKS.length) return finish();
          build();
        }
      } else if (fall > 0) {
        fall += dt;
        x += vx * dt;
        z += vz * dt;
        ball.position.set(x, R - fall * fall * 14, z);
        if (fall > 0.8) {
          if (--left <= 0) return finish();
          place();
        }
      } else {
        secs += dt;
        vx += tx * PUSH * dt;
        vz += tz * PUSH * dt;
        const slow = Math.exp(-1.5 * dt);
        vx *= slow;
        vz *= slow;
        for (let step = 0; step < 3; step++) {
          x += (vx * dt) / 3;
          z += (vz * dt) / 3;
          const [c, r] = [Math.round(x + (d.w - 1) / 2), Math.round(z + (d.h - 1) / 2)];
          for (let rr = r - 1; rr <= r + 1; rr++)
            for (let cc = c - 1; cc <= c + 1; cc++) {
              if (d.at(cc, rr) !== "#") continue;
              const [ox, oz] = [x - Math.max(X(cc) - 0.5, Math.min(X(cc) + 0.5, x)), z - Math.max(Z(rr) - 0.5, Math.min(Z(rr) + 0.5, z))];
              const far = Math.hypot(ox, oz) || 0.0001;
              if (far >= R) continue;
              const [nx, nz] = [ox / far, oz / far];
              x += nx * (R - far);
              z += nz * (R - far);
              const into = vx * nx + vz * nz;
              if (into < 0) {
                vx -= 1.4 * into * nx;
                vz -= 1.4 * into * nz;
                if (into < -2.5) sfx.tick();
              }
            }
        }
        const speed = Math.hypot(vx, vz);
        if (speed > 0.01) ball.quaternion.premultiply(spin.setFromAxisAngle(axis.set(vz / speed, 0, -vx / speed), (speed * dt) / R));
        ball.position.set(x, R, z);
        // Over the edge only once most of the marble is past it.
        if ([[0.12, 0.12], [-0.12, 0.12], [0.12, -0.12], [-0.12, -0.12]].every(([ax, az]) => under(x + ax, z + az) === "o")) {
          fall = 0.001;
          sfx.down();
        }
        for (const g of gems)
          if (!g.got && Math.hypot(g.x - x, g.z - z) < 0.5) {
            g.got = true;
            g.mesh.visible = false;
            got++;
            score += 30;
            sfx.right();
          }
        if (!fall && Math.hypot(X(d.goal[0]) - x, Z(d.goal[1]) - z) < 0.38) {
          won = 0.8;
          cleared++;
          score += 100 + Math.max(0, Math.round((45 - secs) * 2));
          sfx.snap();
        }
      }
      tick += dt;
      if (tick > 0.15) {
        tick = 0;
        setHud({ deck: Math.min(DECKS.length, n + 1), gems: got, left, score });
      }
    });

    function finish() {
      over = true;
      setHud({ deck: Math.min(DECKS.length, n + 1), gems: got, left: Math.max(0, left), score });
      done.current({ score, points: 0, note: `${cleared} of ${DECKS.length} decks cleared, ${got} gem${got === 1 ? "" : "s"}.` });
    }
    function place() {
      [x, z, vx, vz, fall] = [X(d.start[0]), Z(d.start[1]), 0, 0, 0];
      ball.position.set(x, R, z);
      ball.scale.setScalar(1);
    }
    function build() {
      st.scene.remove(board);
      board.traverse((o) => {
        if (o === ball) return;
        const mesh = o as THREE.Mesh;
        mesh.geometry?.dispose();
        for (const mat of [mesh.material].flat()) mat?.dispose();
      });
      d = deck(n);
      secs = 0;
      board = new THREE.Group();
      const cells: [number, number, string][] = [];
      for (let r = 0; r < d.h; r++) for (let c = 0; c < d.w; c++) cells.push([c, r, d.at(c, r)]);
      const floors = cells.filter(([, , ch]) => ch !== "o" && ch !== "#");
      const walls = cells.filter(([, , ch]) => ch === "#");
      const floor = new THREE.InstancedMesh(new THREE.BoxGeometry(0.97, 0.3, 0.97), new THREE.MeshStandardMaterial({ roughness: 0.7 }), floors.length);
      floors.forEach(([c, r], i) => {
        floor.setMatrixAt(i, m.makeTranslation(X(c), -0.15, Z(r)));
        floor.setColorAt(i, new THREE.Color((c + r) % 2 ? "#19C3A6" : "#15A891"));
      });
      const wall = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.9, 1), new THREE.MeshStandardMaterial({ color: "#4A5FB0", roughness: 0.5 }), walls.length);
      walls.forEach(([c, r], i) => wall.setMatrixAt(i, m.makeTranslation(X(c), 0.15, Z(r))));
      board.add(floor, wall);
      gems = d.gems.map(([c, r]) => {
        const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.22), new THREE.MeshStandardMaterial({ color: "#FFC93C", emissive: "#B07A00", flatShading: true }));
        mesh.position.set(X(c), 0.5, Z(r));
        board.add(mesh);
        return { mesh, x: X(c), z: Z(r), got: false };
      });
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 28), new THREE.MeshBasicMaterial({ color: "#FF6B4A" }));
      pad.position.set(X(d.goal[0]), 0.02, Z(d.goal[1]));
      ring3 = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.05, 8, 28), new THREE.MeshBasicMaterial({ color: "#FFFFFF" }));
      ring3.rotation.x = Math.PI / 2;
      ring3.position.set(X(d.goal[0]), 0.08, Z(d.goal[1]));
      board.add(pad, ring3, ball);
      st.scene.add(board);
      place();
    }

    st.scene.add(stars(), new THREE.HemisphereLight("#FFFFFF", "#24407F", 1.5));
    const sun = new THREE.DirectionalLight("#FFE9C4", 1.8);
    sun.position.set(-4, 10, 6);
    st.scene.add(sun);
    build();
    return () => {
      keys.stop();
      st.stop();
    };
  }, [can, stick]);

  if (can === false) return <p className="flex h-full min-h-60 items-center justify-center px-6 text-center text-lg font-semibold">This computer can&apos;t draw 3D. A phone or another computer will probably work.</p>;
  return (
    <div className="relative h-full min-h-[24rem] w-full touch-none select-none overflow-hidden [-webkit-touch-callout:none]" onContextMenu={(e) => e.preventDefault()} {...on}>
      <canvas ref={canvas} className="h-full w-full" role="img" aria-label="A marble on a board that tips the way you push" />
      {ring}
      <p className="lula-shout pointer-events-none absolute left-4 top-3 text-4xl tabular-nums">{hud.score}</p>
      <p className="pointer-events-none absolute right-4 top-3 rounded-lg bg-[var(--deep)] px-3 py-1.5 text-lg font-bold tabular-nums">
        Deck {hud.deck} of {DECKS.length} · {hud.left} marble{hud.left === 1 ? "" : "s"}
      </p>
      <p className="pointer-events-none absolute inset-x-0 bottom-3 text-center font-semibold text-white/80">
        <span className="[@media(pointer:coarse)]:hidden">Arrow keys tip the board.</span>
        <span className="hidden [@media(pointer:coarse)]:inline">{tilt === "on" ? "Lean your phone to tip the board." : tilt === "no" ? "This phone won't share how it's held. Drag to tip the board." : "Drag anywhere to tip the board."}</span>
      </p>
      {canTilt && tilt !== "no" && (
        <button type="button" onPointerDown={(e) => e.stopPropagation()} onClick={askTilt} aria-pressed={tilt === "on"} className="absolute bottom-12 left-1/2 min-h-14 -translate-x-1/2 whitespace-nowrap rounded-xl bg-[var(--gold)] px-5 text-lg font-extrabold text-[var(--ink)]">
          {tilt === "on" ? "Stop leaning, use drag" : "Lean your phone to play"}
        </button>
      )}
    </div>
  );
}
