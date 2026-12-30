"use client";

// The Press Start gaming PC. It's the same machine teens build in the class, and
// it comes apart when you tell it to.

import dynamic from "next/dynamic";
import { useState } from "react";
import { StageBox, useCanDraw } from "@/components/lula/stage-box";

const PcStage = dynamic(() => import("./pc-stage"), { ssr: false });

export function PressPc() {
  const [apart, setApart] = useState(false);
  const can = useCanDraw();
  return (
    <div className="relative h-[24rem] sm:h-[32rem] lg:h-[40rem]">
      {can === false ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src="/images/lula/press-start-pc.webp" alt="A gaming PC with a glass side and gold lights" className="h-full w-full object-contain" />
      ) : (
        <StageBox label={apart ? "A gaming PC, pulled apart so every piece floats on its own" : "A gaming PC with a glass side and gold lights. Drag to turn it"} scene={PcStage} with={{ apart }} />
      )}
      {can && (
        <button type="button" aria-pressed={apart} onClick={() => setApart(!apart)} className="absolute bottom-4 left-1/2 min-h-12 -translate-x-1/2 whitespace-nowrap bg-[var(--ink)] px-6 font-bold text-white hover:bg-[var(--panel)]">
          {apart ? "Put it back together" : "Take it apart"}
        </button>
      )}
    </div>
  );
}
