"use client";

import { useState } from "react";
import type { ArcadeGame } from "@/lib/lula/maker";
import { ArcadeList } from "./arcade-list";
import { GameStage } from "./game-stage";

export function Arcade() {
  const [playing, setPlaying] = useState<{ id: string; made?: ArcadeGame } | null>(null);
  return (
    <>
      <ArcadeList friends={0} busy={false} onPlay={(id, made) => setPlaying({ id, made })} onTogether={() => {}} wide />
      {playing && <GameStage id={playing.id} made={playing.made} onExit={() => setPlaying(null)} />}
    </>
  );
}
