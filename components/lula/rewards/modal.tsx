"use client";

// One reward, up close: what you get, your size, how it gets to you, and the
// asking. The mall and the Reward Center open the same one.

import dynamic from "next/dynamic";
import { useEffect, useRef } from "react";
import { Bookmark, X } from "lucide-react";
import { useDeck } from "@/components/lula/center/side";
import { owns } from "@/lib/lula/catalog";
import { useLula, wear } from "@/lib/lula/progress";
import { twin, type CanAsk, type Reward } from "@/lib/lula/rewards";
import { fmt } from "./parts";
import { AskBox, RewardPicture, useReward } from "./shelf";

const PlayerStage = dynamic(() => import("@/components/lula/player-stage"), { ssr: false });

export function RewardModal({ r, canAsk, onAsked, onClose }: { r: Reward; canAsk: CanAsk | "got"; onAsked: () => void; onClose: () => void }) {
  const box = useRef<HTMLDialogElement>(null);
  // A backpack shows best from behind.
  const turn = useRef(r.wear === "extra:10" ? 2.6 : 0.35);
  const save = useLula();
  const a = useReward(r, useDeck() ? "little" : "teen", onAsked);
  const pair = twin(r.wear);
  useEffect(() => {
    const el = box.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog ref={box} aria-labelledby="look-title" className="look-panel" onClose={() => !box.current?.open && onClose()} onClick={(e) => e.target === e.currentTarget && onClose()} onKeyDown={(e) => e.stopPropagation()}>
      <div className="grid md:grid-cols-[1.1fr_1fr]">
        {pair ? (
          <div className="irl-pair">
            <figure>
              <RewardPicture r={r} className="h-full w-full !p-4" />
              <figcaption>For you, in real life</figcaption>
            </figure>
            <figure className="irl-avatar">
              <PlayerStage look={wear(save.look, pair.slot, pair.i)} show="player" turn={turn} still awake />
              <figcaption>For your avatar</figcaption>
            </figure>
          </div>
        ) : (
          <div className="look-panel-pic">
            <RewardPicture r={r} className="w-full !p-6" />
          </div>
        )}
        <div className="flex flex-col p-6 sm:p-9">
          <button type="button" onClick={onClose} aria-label="Close" className="absolute right-3 top-3 z-10 grid h-12 w-12 place-items-center rounded-full bg-[#0b1230] !text-white">
            <X className="h-6 w-6" aria-hidden />
          </button>
          <h2 id="look-title" className="lula-shout pr-14 text-4xl sm:text-5xl">
            {r.title}
          </h2>
          <p className="mt-3 text-3xl font-extrabold tabular-nums">{fmt(r.points)} points</p>
          {r.about && <p className="mt-4 text-lg leading-relaxed">{r.about}</p>}
          {pair && (
            <p className="mt-3 text-lg font-semibold leading-snug">
              {canAsk === "got" ? `One for you, and the ${pair.name} for your avatar.` : owns(save, pair.slot, pair.i) ? `Your avatar already has the ${pair.name}. This gets you the real one.` : `You get both: the real one, and the ${pair.name} for your avatar when your grown-up says yes.`}
            </p>
          )}
          <p className="mt-3 font-medium text-[#4A5677]">
            {r.left < 6 ? `${r.left} left` : "In stock"}
            {r.sizes.some(Boolean) && `. Sizes ${r.sizes.join(", ")}`}
            {r.from && `. Given by ${r.from}`}
          </p>
          <div className="mt-4 flex flex-1 flex-col text-lg">
            <AskBox a={a} canAsk={canAsk} />
          </div>
          {a.step !== "sent" && canAsk !== "got" && (
            <button type="button" aria-pressed={a.pinned} onClick={a.pin} className="mt-4 flex min-h-12 items-center gap-2 self-start font-bold underline-offset-4 hover:underline">
              <Bookmark className="h-6 w-6" fill={a.pinned ? "currentColor" : "none"} aria-hidden />
              {a.pinned ? "You're saving for this" : "Save up for this"}
            </button>
          )}
        </div>
      </div>
    </dialog>
  );
}
