"use client";

// Four grown-up jobs, each with one small thing to try. The games are the
// real idea made tiny: put a block online, check who's asking to come in, keep
// copies somewhere safe, build a robot and code it. Nobody can lose.

import { useRef, useState } from "react";
import { CREW, type CrewId } from "@/lib/lula/little/full-sync";
import { say } from "@/lib/lula/little/say";
import { sfx } from "@/lib/lula/sound";
import { SayButton } from "@/components/lula/little/say-button";
import { Cloud } from "./cloud";
import { Copycat } from "./copycat";
import { FlatCloud, FlatCopycat, FlatRobot, FlatWires } from "./flat-toys";
import { Robot } from "./robot";
import { Wires } from "./wires";

const TRY: Record<CrewId, { go: string; what: string; color: string }> = {
  zai: { go: "Get the block online", what: "The lights work, but nobody has internet! Run a cable from the tower to every building.", color: "#2463e0" },
  nari: { go: "Spot the copycat", what: "Four SOLOs want in. One is a hacked machine in disguise. Catch it before it gets past the gate!", color: "#7a3fd0" },
  kairon: { go: "Save it to the cloud", what: "Your drawing, your song and your story are only on this tablet. Send copies up, just in case!", color: "#cf3a50" },
  omarian: { go: "Build a robot", what: "Pick the parts, then write the code. Your robot does exactly what you tell it.", color: "#d4570f" },
};
const ICON: Record<CrewId, React.ReactNode> = {
  zai: <path d="M2.500 9.500a14 14 0 0 1 19 0M6 13.300a9 9 0 0 1 12 0M9.300 17a4.300 4.300 0 0 1 5.400 0M12 20.500h.01" />,
  nari: <path d="M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13zM15.500 15.500 21 21" />,
  kairon: <path d="M12 20v-8m-3.500 3L12 11.500l3.500 3.500M6.500 17A4.500 4.500 0 0 1 6 8a6 6 0 0 1 11.500-.5A4.800 4.800 0 0 1 18 17" />,
  omarian: <path d="M6 9h12v10H6zM12 9V4.500M9.500 13v1.500M14.500 13v1.500M3 12.500v3M21 12.500v3" />,
};
const TOYS: Record<CrewId, () => React.ReactNode> = {
  zai: () => <Wires flat={<FlatWires />} />,
  nari: () => <Copycat flat={<FlatCopycat />} />,
  kairon: () => <Cloud flat={<FlatCloud />} />,
  omarian: () => <Robot flat={<FlatRobot />} />,
};

export function Jobs() {
  const [id, setId] = useState<CrewId>("zai");
  const stage = useRef<HTMLDivElement>(null);
  const who = CREW.find((c) => c.id === id)!;
  const Toy = TOYS[id];
  return (
    <>
      <ul className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {CREW.map((c, i) => (
          <li key={c.id} className="job" style={{ "--c": TRY[c.id].color } as React.CSSProperties}>
            <span className="sync-face" style={{ "--d": `${i * -2.3}s` } as React.CSSProperties}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/images/lula/crew/${c.id}-wide.webp`} width={640} height={640} alt="" loading="lazy" />
            </span>
            <h3 className="mt-5 text-3xl">{c.name}</h3>
            <p className="mt-1 text-lg leading-snug">{c.does}</p>
            <p className="mb-4 mt-2 text-lg font-bold leading-snug">Grown-ups who do this are {c.job}.</p>
            <button
              type="button"
              aria-pressed={c.id === id}
              className="job-go"
              onClick={() => {
                setId(c.id);
                sfx.tick();
                say(TRY[c.id].what);
                stage.current?.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
              }}
            >
              <svg viewBox="0 0 24 24" aria-hidden>{ICON[c.id]}</svg>
              {TRY[c.id].go}
            </button>
          </li>
        ))}
      </ul>
      <div ref={stage} className="sync-stage" style={{ "--c": TRY[id].color } as React.CSSProperties} aria-labelledby="try-it" role="group">
        <div className="sync-stage-top">
          <div className="flex-1">
            <h3 id="try-it" className="text-2xl sm:text-4xl">{TRY[id].go}</h3>
            <p className="mt-1 text-lg leading-snug sm:text-xl">{TRY[id].what}</p>
          </div>
          <SayButton text={`${TRY[id].go}. ${TRY[id].what}`} label={`Hear what to do with ${who.name}`} />
        </div>
        <Toy key={id} />
      </div>
    </>
  );
}
