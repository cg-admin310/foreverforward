"use client";

// "Come to where I am." Calling friends over, the card they see, and the light
// when somebody arrives.

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { cn } from "@/lib/utils";
import { roomy, type CallsHook } from "@/lib/lula/calls";
import { job as findJob } from "@/lib/lula/outpost/jobs";
import type { PalsHook } from "@/lib/lula/pals";
import type { Friend } from "@/lib/lula/room";
import { WHERE } from "@/lib/lula/world";
import { useDeck } from "./side";

export function CallPanel({ calls, pals, friends, here, job }: { calls: CallsHook; pals: PalsHook; /** Players in the same place as you. */ friends: Friend[]; here: string; job?: string }) {
  const deck = useDeck();
  const mates = pals.list.filter((p) => p.kind === "friends").map((p) => ({ ...p, by: !roomy(here) && !!p.handle && friends.some((f) => f.handle === p.handle) }));
  const free = mates.filter((p) => !p.by && !calls.called.includes(p.id)).map((p) => p.id);
  return (
    <div>
      <p className="text-lg leading-relaxed">
        {job ? <>They can jump in on <strong>{job}</strong> with you.</> : <>They&apos;ll see that you&apos;re {WHERE[here]}.</>}{" "}
        It&apos;s up to them if they come.
      </p>
      {free.length > 1 && (
        <button type="button" className="lula-btn mt-4 w-full" disabled={calls.busy} onClick={() => calls.call(free)}>
          Call everyone
        </button>
      )}
      <ul className="mt-4 space-y-2">
        {mates.map((p) => (
          <li key={p.id} className="flex min-h-14 items-center justify-between gap-3 rounded-xl bg-[var(--panel)] px-4 py-2">
            <span className="text-lg font-bold">{p.name}</span>
            {p.by ? (
              <span className="font-bold text-[#45F0A0]">Here with you</span>
            ) : calls.called.includes(p.id) ? (
              <span className="font-semibold text-[var(--soft)]" role="status">
                Called
              </span>
            ) : (
              <button type="button" className="min-h-11 rounded-xl bg-white px-4 font-bold text-[var(--ink)]" aria-label={`Call ${p.name}`} disabled={calls.busy} onClick={() => calls.call([p.id])}>
                Call
              </button>
            )}
          </li>
        ))}
      </ul>
      {calls.error && (
        <p role="alert" className="mt-3 font-semibold text-[#FFB3A1]">
          {calls.error}
        </p>
      )}
      <p className="mt-4 text-sm leading-relaxed text-[var(--soft)]">Friends playing in {deck ? "LULA Center" : "the Center or the valley"} see it within about 20 seconds. If you&apos;re not in a room yet, this opens one.</p>
    </div>
  );
}

/** A friend is calling, or something about a call. `cost` is what saying yes would leave behind. */
export function CallCard({ calls, cost }: { calls: CallsHook; cost?: string }) {
  const c = calls.incoming;
  const card = "fixed inset-x-4 top-20 z-[60] mx-auto flex max-w-lg flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4 text-[var(--ink)]";
  if (!c)
    return calls.going || calls.note ? (
      <p role="status" className={cn(card, "pointer-events-none max-w-sm justify-center text-center text-lg font-bold")}>
        {calls.going ? `Going to ${calls.going}…` : calls.note}
      </p>
    ) : null;
  const job = c.job && findJob(c.job.job);
  return (
    <div role="status" className={card}>
      <div className="min-w-0 flex-1 basis-52">
        <p className="text-lg font-bold leading-snug">{job ? `${c.name} wants you on a job: ${job.name}` : `${c.name} is calling you over. They're ${WHERE[c.place] ?? "in the Center"}.`}</p>
        {cost && <p className="leading-snug">{cost}</p>}
      </div>
      <div className="flex gap-2">
        <button type="button" className="lula-btn whitespace-nowrap" disabled={calls.busy} onClick={calls.yes}>
          {job ? "Jump in" : "Go to them"}
        </button>
        <button type="button" className="min-h-12 px-3 font-bold underline underline-offset-4" disabled={calls.busy} onClick={calls.notNow}>
          Not now
        </button>
      </div>
    </div>
  );
}

/** When you last came into a place. Whoever is already there doesn't light up. */
let came = 0;
export const justCame = () => void (came = performance.now());
export const settled = () => performance.now() - came > 1500;

/** Bright at the feet, gone at the top. */
const FADE = new THREE.DataTexture(new Uint8Array(Array.from({ length: 64 }, (_, i) => [0, Math.round(255 * (1 - i / 63) ** 1.6), 0, 255]).flat()), 1, 64);
FADE.magFilter = THREE.LinearFilter;
FADE.needsUpdate = true;

/** One soft column of light where somebody just showed up. Set `onRef` to true to start it. */
export function Arrival({ onRef }: { onRef: React.RefObject<boolean> }) {
  const g = useRef<THREE.Group>(null);
  const t = useRef(9);
  const glow = useRef<THREE.MeshBasicMaterial>(null);
  const ring = useRef<THREE.MeshBasicMaterial>(null);
  useFrame((_, dt) => {
    if (onRef.current) [onRef.current, t.current] = [false, 0];
    const b = g.current!;
    b.visible = t.current < 1;
    if (!b.visible) return;
    t.current += Math.min(dt, 0.05) / 0.9;
    const k = Math.min(1, t.current);
    b.children[0].scale.set(1 - k * 0.7, 1, 1 - k * 0.7);
    b.children[1].scale.setScalar(0.5 + k * 1.6);
    glow.current!.opacity = 0.55 * (1 - k);
    ring.current!.opacity = 0.9 * (1 - k);
  });
  return (
    <group ref={g} visible={false}>
      <mesh position={[0, 2.2, 0]}>
        <cylinderGeometry args={[0.75, 0.75, 4.4, 24, 1, true]} />
        <meshBasicMaterial ref={glow} color="#7DF5E0" alphaMap={FADE} transparent depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.8, 1, 40]} />
        <meshBasicMaterial ref={ring} color="#45F0A0" transparent depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}
