"use client";
import { finishSyncTask } from "@/lib/lula/little/sync-learning";

// Spot the copycat: three things a security analyst really checks. Is the name
// spelled right? Is the web address right? Is it asking for something it
// shouldn't? Picking wrong just scans a good one, and it waves you on.

import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { say } from "@/lib/lula/little/say";
import type { SoloId } from "@/lib/lula/little/solo";
import { sfx } from "@/lib/lula/sound";
import { OrFlat } from "./or-flat";
import { Line, Steps, useToy } from "./toy-kit";

const Scene = dynamic(() => import("./gate-scene"), { ssr: false });
const SCAN = 950;
const ROUNDS: { solo: SoloId; ask: string; tags: string[]; fake: number; why: string; mono?: boolean }[] = [
  { solo: "echo", ask: "The guest list says Echo. Whose name tag is spelled wrong?", tags: ["Echo", "Echo", "Ecno", "Echo"], fake: 2, why: "Ecno isn't Echo! The H turned into an N.", mono: true },
  { solo: "skim", ask: "Our city's address is tessel.city. Who has a trick one?", tags: ["tessel.city", "tessle.city", "tessel.city", "tessel.city"], fake: 1, why: "The E and the L got switched. One wrong letter takes you somewhere else!", mono: true },
  { solo: "sprig", ask: "Who's asking for something they should never ask for?", tags: ["Want to race?", "Nice drawing!", "Is it lunch yet?", "What's your password?"], fake: 3, why: "Keep your password secret. Only tell your grown-up!" },
];

export function Copycat({ flat }: { flat: React.ReactNode }) {
  const { can, calm, awake, ready, boxRef, onReady, later } = useToy();
  const [firsts,setFirsts] = useState(0);
  const [round, setRound] = useState(0);
  const [pick, setPick] = useState<{ i: number; key: number } | null>(null);
  const [clear, setClear] = useState<number[]>([]);
  const [caught, setCaught] = useState(false);
  const [busy, setBusy] = useState(false);
  const spotsRef = useRef<(HTMLElement | null)[]>([]);
  if (can === false) return flat;
  const r = ROUNDS[round];
  const last = round === ROUNDS.length - 1;
  const check = (i: number) => {
    if (busy || caught || clear.includes(i)) return;
    setBusy(true);
    setPick({ i, key: (pick?.key ?? 0) + 1 });
    sfx.tick();
    later(calm ? 0 : SCAN, () => {
      setBusy(false);
      if (i !== r.fake) {
        setClear((c) => [...c, i]);
        return sfx.right();
      }
      const score = firsts + Number(clear.length===0);
      if (last) finishSyncTask("copycat","3D",{right:score,of:ROUNDS.length});
      setFirsts(last ? 0 : score);
      setCaught(true);
      sfx.win();
      say(`Caught it! ${r.why}`);
    });
  };
  return (
    <div ref={boxRef} className="toy toy-gate">
      <Steps names={["Check the name", "Check the address", "Check the question"]} at={round} done={last && caught} />
      <div className="relative h-[30rem] sm:h-[27rem]">
        <OrFlat flat={flat}>{can && <Scene key={r.solo} solo={r.solo} fake={r.fake} pick={pick} caught={caught} spotsRef={spotsRef} still={calm} awake={awake} onReady={onReady} />}</OrFlat>
        {ready &&
          r.tags.map((tag, i) => {
            const bad = caught && i === r.fake;
            return (
              <button key={`${round}${i}`} ref={(b) => void (spotsRef.current[i] = b)} type="button" className="toy-spot gate-spot" onClick={() => check(i)}>
                <span className={cn("gate-tag", r.mono && "is-mono", bad && "is-bad", clear.includes(i) && "is-good")}>
                  {tag}
                  {bad && <span className="sr-only">. Copycat, locked out</span>}
                  {clear.includes(i) && <span className="sr-only">. Checked, it&apos;s real</span>}
                </span>
              </button>
            );
          })}
      </div>
      <Line
        go={caught && (last ? "Do it again" : "Next check")}
        onGo={() => {
          const next = last ? 0 : round + 1;
          setRound(next);
          setPick(null);
          setClear([]);
          setCaught(false);
          say(ROUNDS[next].ask);
        }}
      >
        {caught ? r.why : busy ? "Scanning..." : clear.length ? `That one's real. ${r.ask}` : r.ask}
      </Line>
    </div>
  );
}
