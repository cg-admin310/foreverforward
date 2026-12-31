"use client";

// Comet Tail: fly a comet around a tiny planet. Stardust makes your tail longer. Don't fly into it.

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { sfx } from "@/lib/lula/sound";
import { useCanDraw } from "../stage-box";
import { heldKeys, stage, stars } from "./stage3d";
import type { GameProps } from "./types";

const R = 5;
/** How far apart the pieces of tail sit, as an angle around the planet. */
const GAP = 0.055;
const MOST = 420;
const ROCKS = 14;

export default function CometTail({ onDone }: GameProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const turn = useRef(0);
  const [hud, setHud] = useState({ score: 0, cut: false });
  const done = useRef(onDone);
  useEffect(() => void (done.current = onDone));
  const can = useCanDraw();

  useEffect(() => {
    if (!can) return;
    const keys = heldKeys();
    const p = new THREE.Vector3(0, 1, 0);
    const h = new THREE.Vector3(0, 0, -1);
    const [axis, v, eye, m, q] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Matrix4(), new THREE.Quaternion()];
    const trail: THREE.Vector3[] = [];
    const rocks: THREE.Vector3[] = [];
    let [len, gone, score, over, tick, cutIn, cutFor] = [10, 0, 0, 0, 0, 9, 0];
    /** Somewhere on the planet that isn't right in front of the comet. */
    const spot = (away = 0.9) => {
      do v.randomDirection();
      while (v.angleTo(p) < away || rocks.some((r) => r.angleTo(v) < 0.3));
      return v.clone();
    };

    const st = stage(canvas.current!, { sky: "#0A1533" }, (dt, t) => {
      dust.rotation.y = t * 3;
      dust.scale.setScalar(1 + Math.sin(t * 6) * 0.15);
      shard.rotation.z = t * 2;
      if (over) {
        over += dt;
        head.scale.setScalar(Math.max(0.01, 1 - over * 2));
        if (over > 1.1 && over < 50) {
          over = 99;
          done.current({ score, points: 0, note: `${score} piece${score === 1 ? "" : "s"} of stardust, and a tail ${Math.min(len, trail.length)} long.` });
        }
        return;
      }
      const steer = (keys.held.has("arrowleft") || keys.held.has("a") ? 1 : 0) - (keys.held.has("arrowright") || keys.held.has("d") ? 1 : 0) + turn.current;
      h.applyAxisAngle(p, Math.max(-1, Math.min(1, steer)) * 2.5 * dt);
      const go = Math.min(1.45, 0.8 + score * 0.014) * dt;
      axis.crossVectors(p, h).normalize();
      p.applyAxisAngle(axis, go).normalize();
      h.applyAxisAngle(axis, go);
      h.addScaledVector(p, -h.dot(p)).normalize();
      gone += go;
      while (gone >= GAP) {
        gone -= GAP;
        trail.push(p.clone());
        if (trail.length > MOST) trail.shift();
      }
      const n = Math.min(len, trail.length);
      for (let i = 0; i < n; i++) {
        const at = trail[trail.length - 1 - i];
        const s = i < 2 ? 0.01 : 0.2 * (1 - (i / n) * 0.6);
        tail.setMatrixAt(i, m.compose(v.copy(at).multiplyScalar(R + 0.22), q, eye.setScalar(s)));
        if (i >= 6 && at.angleTo(p) < 0.05) crash();
      }
      tail.count = n;
      tail.instanceMatrix.needsUpdate = true;
      head.position.copy(p).multiplyScalar(R + 0.26);
      head.up.copy(p);
      head.lookAt(v.copy(head.position).add(h));
      for (const r of rocks) if (r.angleTo(p) < 0.105) crash();
      if (dustAt.angleTo(p) < 0.11) {
        score++;
        len = Math.min(MOST, len + 5);
        sfx.right();
        if (score % 3 === 0 && rocks.length < ROCKS) {
          const r = spot(1.2);
          rock.setMatrixAt(rocks.length, m.compose(v.copy(r).multiplyScalar(R + 0.1), q.setFromUnitVectors(eye.set(0, 1, 0), r), eye.setScalar(1)));
          rocks.push(r);
          rock.count = rocks.length;
          rock.instanceMatrix.needsUpdate = true;
          q.identity();
        }
        dustAt.copy(spot());
        dust.position.copy(dustAt).multiplyScalar(R + 0.35);
      }
      // Now and then, a blue shard shows up. It cuts your tail in half.
      if (cutFor > 0) {
        cutFor -= dt;
        if (shardAt.angleTo(p) < 0.12) {
          len = Math.max(10, Math.round(len / 2));
          cutFor = 0;
          sfx.snap();
        }
        if (cutFor <= 0) {
          shard.visible = false;
          cutIn = 10 + Math.random() * 6;
        }
      } else if (len > 30 && (cutIn -= dt) <= 0) {
        cutFor = 8;
        shardAt.copy(spot());
        shard.position.copy(shardAt).multiplyScalar(R + 0.4);
        shard.lookAt(0, 0, 0);
        shard.visible = true;
      }
      const b = st.back(0.85);
      eye.copy(p).multiplyScalar(R + 10.5 * b).addScaledVector(h, -3.2 * b);
      st.camera.position.lerp(eye, Math.min(1, dt * 5));
      st.camera.up.lerp(p, Math.min(1, dt * 5)).normalize();
      st.camera.lookAt(v.copy(p).multiplyScalar(R).addScaledVector(h, 2.4));
      // A small arrow by the comet always points at the stardust, even when it is around the far side.
      way.copy(dustAt).addScaledVector(p, -dustAt.dot(p));
      aim.visible = way.lengthSq() > 0.0004 && dustAt.angleTo(p) > 0.5;
      way.normalize();
      aim.position.copy(p).multiplyScalar(R + 0.3).addScaledVector(way, 1.1);
      aim.quaternion.setFromUnitVectors(eye.set(0, 1, 0), way);
      sun.position.copy(st.camera.position);
      tick += dt;
      if (tick > 0.15) {
        tick = 0;
        setHud({ score, cut: cutFor > 0 });
      }
    });
    function crash() {
      if (over) return;
      over = 0.001;
      sfx.wrong();
      setHud({ score, cut: false });
    }

    const planet = new THREE.Mesh(new THREE.IcosahedronGeometry(R, 6), new THREE.MeshStandardMaterial({ color: "#2B4A9A", flatShading: true, roughness: 0.9 }));
    // Flat patches on the ground, so you can see how fast you're going.
    const patch = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 7), new THREE.MeshBasicMaterial(), 70);
    for (let i = 0; i < 70; i++) {
      v.randomDirection();
      patch.setMatrixAt(i, m.compose(v.clone().multiplyScalar(R + 0.02), q.setFromUnitVectors(eye.set(0, 0, 1), v), eye.setScalar(0.25 + Math.random() * 0.7)));
      patch.setColorAt(i, new THREE.Color(["#24407F", "#3559B5", "#1E3672", "#3559B5", "#19C3A6"][i % 5]));
    }
    q.identity();
    const tail = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: "#FFC93C" }), MOST);
    tail.count = 0;
    tail.frustumCulled = false;
    const rock = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.42), new THREE.MeshStandardMaterial({ color: "#FF6B4A", flatShading: true, emissive: "#7A1F0C" }), ROCKS);
    rock.count = 0;
    rock.frustumCulled = false;
    const head = new THREE.Group();
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.7, 12), new THREE.MeshBasicMaterial({ color: "#FFFFFF" }));
    nose.rotation.x = Math.PI / 2;
    head.add(nose, new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), new THREE.MeshBasicMaterial({ color: "#FFC93C", transparent: true, opacity: 0.35 })));
    const dust = new THREE.Mesh(new THREE.OctahedronGeometry(0.28), new THREE.MeshBasicMaterial({ color: "#5CF2D6" }));
    const dustAt = spot();
    dust.position.copy(dustAt).multiplyScalar(R + 0.35);
    const way = new THREE.Vector3();
    const aim = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.36, 3), new THREE.MeshBasicMaterial({ color: "#5CF2D6" }));
    const shard = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.09, 8, 20), new THREE.MeshBasicMaterial({ color: "#8FB8FF" }));
    const shardAt = new THREE.Vector3();
    shard.visible = false;
    const sun = new THREE.DirectionalLight("#FFFFFF", 2.2);
    st.scene.add(stars(700), new THREE.HemisphereLight("#FFFFFF", "#0F1E45", 0.9), sun, planet, patch, tail, rock, head, dust, shard, aim);
    st.camera.position.set(0, R + 8, 6);
    return () => {
      keys.stop();
      st.stop();
    };
  }, [can]);

  if (can === false) return <p className="flex h-full min-h-60 items-center justify-center px-6 text-center text-lg font-semibold">This computer can&apos;t draw 3D. A phone or another computer will probably work.</p>;
  return (
    <div className="relative h-full min-h-[24rem] w-full touch-none select-none overflow-hidden [-webkit-touch-callout:none]" onContextMenu={(e) => e.preventDefault()}>
      <canvas ref={canvas} className="h-full w-full" role="img" aria-label="A comet with a long gold tail, flying around a small planet" />
      <p className="lula-shout pointer-events-none absolute left-4 top-3 text-5xl tabular-nums">{hud.score}</p>
      {hud.cut && <p className="pointer-events-none absolute inset-x-0 top-4 text-center text-lg font-bold text-[#8FB8FF]">A blue ring! It cuts your tail in half.</p>}
      {([[1, "Turn left", "left-3", ArrowLeft], [-1, "Turn right", "right-3", ArrowRight]] as const).map(([d, label, side, Icon]) => (
        <button
          key={d}
          type="button"
          aria-label={label}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            turn.current = d;
          }}
          onPointerUp={() => turn.current === d && (turn.current = 0)}
          onPointerCancel={() => turn.current === d && (turn.current = 0)}
          className={cn("absolute bottom-3 flex h-20 w-24 touch-none items-center justify-center rounded-2xl bg-[var(--gold)] text-[var(--ink)] active:brightness-110 sm:h-24 sm:w-28", side)}
        >
          <Icon className="h-9 w-9" aria-hidden />
        </button>
      ))}
    </div>
  );
}
