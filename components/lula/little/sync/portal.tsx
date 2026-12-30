"use client";

// The way into Keep It Cool. The window is a blob that wobbles; press play and
// it swells until the game fills the screen. Closing it pours back the same way.

import { useCallback, useEffect, useRef, useState } from "react";
import { CoolFrame } from "@/components/lula/little/cool-game";
import { useCalm } from "@/components/lula/stage-box";
import { COOL, COOL_BACK, DROPS } from "@/lib/lula/little/full-sync";
import { hush } from "@/lib/lula/little/say";
import { pickSolo, SOLOS, useSolo } from "@/lib/lula/little/solo";
import { callSolo, sync } from "@/lib/lula/little/sync-state";
import { sfx } from "@/lib/lula/sound";
import { SayButton } from "@/components/lula/little/say-button";

const POINTS = 56;
/** A wobbly blob that grows from the window (k = 0) to past every corner (k = 1). */
function blob(from: DOMRect, k: number, t: number) {
  const [cx, cy] = [from.left + from.width / 2, from.top + from.height / 2];
  const big = Math.hypot(Math.max(cx, innerWidth - cx), Math.max(cy, innerHeight - cy)) * 1.25;
  const out: string[] = [];
  for (let i = 0; i < POINTS; i++) {
    const a = (i / POINTS) * Math.PI * 2;
    const wob = 1 + (Math.sin(a * 3 + t * 5) * 0.09 + Math.sin(a * 5 - t * 4) * 0.055 + Math.sin(a * 2 + t * 3) * 0.05) * (1 - k * 0.5);
    const rx = from.width * 0.48 + (big - from.width * 0.48) * k;
    const ry = from.height * 0.48 + (big - from.height * 0.48) * k;
    out.push(`${(cx + Math.cos(a) * rx * wob).toFixed(1)}px ${(cy + Math.sin(a) * ry * wob).toFixed(1)}px`);
  }
  return `polygon(${out.join(",")})`;
}

export function Portal() {
  const drop = DROPS[0];
  const solo = useSolo();
  const calm = useCalm();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDialogElement>(null);
  const hole = useRef<HTMLButtonElement>(null);
  const run = useRef(0);
  const pour = useCallback(
    (into: boolean, done?: () => void) => {
      cancelAnimationFrame(run.current);
      const el = box.current!;
      if (calm) {
        el.style.clipPath = "none";
        return done?.();
      }
      const from = hole.current!.getBoundingClientRect();
      const start = performance.now();
      const long = into ? 950 : 620;
      const tick = () => {
        const x = Math.min(1, (performance.now() - start) / long);
        const k = into ? x * x * x * (x * (x * 6 - 15) + 10) : 1 - (1 - (1 - x) ** 3);
        el.style.clipPath = blob(from, k, (performance.now() - start) / 1000);
        if (x < 1) run.current = requestAnimationFrame(tick);
        else {
          if (into) el.style.clipPath = "none";
          done?.();
        }
      };
      tick();
    },
    [calm]
  );
  const play = () => {
    hush();
    sfx.win();
    setOpen(true);
  };
  useEffect(() => {
    if (!open) return;
    box.current!.showModal();
    document.documentElement.style.overflow = "hidden";
    // The world behind it rests once the game covers it.
    pour(true, () => sync.set({ playing: true }));
    return () => {
      cancelAnimationFrame(run.current);
      document.documentElement.style.overflow = "";
      sync.set({ playing: false });
    };
  }, [open, pour]);
  const leave = () => {
    sync.set({ playing: false });
    pour(false, () => setOpen(false));
  };
  return (
    <div className="grid items-center gap-8 lg:grid-cols-[1.35fr_1fr] lg:gap-12">
      <button ref={hole} type="button" onClick={play} className="sync-hole" aria-label={`Play ${COOL.name}`}>
        <span className="sync-hole-in">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/images/lula/${drop.art}.webp`} alt="" />
          <span className="sync-play" aria-hidden>
            <svg viewBox="0 0 60 60" width="60" height="60">
              <path d="M20 13.500c0-3 3.200-4.800 5.700-3.200l23 14.500c2.400 1.500 2.400 4.900 0 6.400l-23 14.500c-2.500 1.600-5.700-.2-5.700-3.200z" transform="translate(-1 2)" fill="#101d38" />
            </svg>
          </span>
        </span>
      </button>
      <div className="sync-words">
        <h2 id="drops" className="flex items-center gap-4 text-5xl sm:text-7xl">
          {drop.name}
        </h2>
        <div className="mt-4 flex items-start gap-4">
          <p className="flex-1 text-xl leading-snug sm:text-2xl">{drop.line}</p>
          <SayButton text={`${drop.name}. ${drop.line} Pick who flies with you, then press play!`} label="Read this to me" />
        </div>
        <fieldset className="mt-7">
          <legend className="text-xl font-bold">Who flies with you?</legend>
          <div className="mt-3 flex flex-wrap gap-3">
            {SOLOS.map((s) => (
              <button
                key={s.id}
                type="button"
                aria-pressed={s.id === solo.id}
                className="sync-pick"
                style={{ "--c": s.color } as React.CSSProperties}
                onClick={() => {
                  pickSolo(s.id);
                  callSolo();
                  sfx.tick();
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/images/lula/solo/${s.id}.webp`} alt="" />
                {s.name}
              </button>
            ))}
          </div>
          <p className="mt-3 text-lg" aria-live="polite">
            {solo.name}: {solo.is.toLowerCase()}.
          </p>
        </fieldset>
        <button type="button" onClick={play} className="little-btn little-btn-gold mt-6">
          Play with {solo.name}
        </button>
      </div>
      {open && (
        <dialog
          ref={box}
          aria-label={COOL.name}
          className="sync-game"
          onCancel={(e) => {
            e.preventDefault();
            leave();
          }}
        >
          <CoolFrame
            back={
              <button type="button" className={COOL_BACK} onClick={leave}>
                Back to Full Sync
              </button>
            }
          />
        </dialog>
      )}
    </div>
  );
}
