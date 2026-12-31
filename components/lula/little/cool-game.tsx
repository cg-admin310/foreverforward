"use client";

// Keep It Cool is a whole game in its own folder. It runs in a frame from this
// same site, so we can see when it ends and pay the points.

import { useEffect, useRef, useState } from "react";
import { COOL } from "@/lib/lula/little/full-sync";
import { useSolo } from "@/lib/lula/little/solo";
import { award, countPlay } from "@/lib/lula/progress";

/** `back` is the way out: a link on the game's own page, a button when it opens on the Full Sync page. */
export function CoolFrame({ back }: { back: React.ReactNode }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const solo = useSolo();
  const [won, setWon] = useState(false);
  useEffect(() => {
    let was = "";
    const id = setInterval(() => {
      const now = frame.current?.contentDocument?.body?.dataset.s ?? "";
      if (now === "end" && was !== "end") {
        award("science", COOL.points, { title: COOL.name, skill: COOL.skill });
        countPlay(COOL.id);
        setWon(true);
      }
      was = now;
    }, 500);
    return () => clearInterval(id);
  }, []);
  return (
    <>
      <div className="flex items-center gap-4 px-3 py-2 text-[#fffdf5]">
        {back}
        <p role="status" className="font-bold sm:text-lg">{won ? `You kept it cool! +${COOL.points} points, and your planet grew.` : ""}</p>
      </div>
      <iframe key={solo.id} ref={frame} src={`${COOL.src}?solo=${solo.id}`} title={COOL.name} allow="autoplay" className="min-h-0 w-full flex-1 border-0" />
    </>
  );
}
