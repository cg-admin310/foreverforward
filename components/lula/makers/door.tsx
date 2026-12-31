"use client";

// Marie Van Brittan Brown's security system: see, talk, then decide.

import { useState } from "react";
import { BellRing, LockOpen, Mic } from "lucide-react";
import { sfx } from "@/lib/lula/sound";
import { Bench, Dial, key, Says, type MachineProps } from "./parts";

interface Visitor {
  hole: number;
  says: string;
  let: boolean;
  right: string;
  wrong: string;
  skin: string;
  coat: string;
  extra: "ball" | "bags" | "cap";
}
const VISITORS: Visitor[] = [
  { hole: 0, says: "It's me, from upstairs! Mama says can we borrow some sugar?", let: true, right: "It's your neighbor's kid. Come on in.", wrong: "That was your neighbor's little kid, and now there's a siren. Look and listen again.", skin: "#8a5534", coat: "#e4a62f", extra: "ball" },
  { hole: 3, says: "Gas company. My badge? I left it in the truck. Just open up.", let: false, right: "No badge, no entry. The guard is on the way, and your door never opened.", wrong: "Wait. He couldn't show you a badge. Lock it and try again.", skin: "#c99873", coat: "#51607d", extra: "cap" },
  { hole: 2, says: "It's your sister! I've got groceries and my arms are falling off.", let: true, right: "That's her, all right. The door clicked open, and you never got up.", wrong: "You called the guard on your own sister. Look and listen again.", skin: "#75452a", coat: "#b8443c", extra: "bags" },
];
const HOLES = ["the lowest hole", "the second hole", "the third hole", "the top hole"];

function Person({ v }: { v: Visitor }) {
  return (
    <g>
      <path d="M-46 210V86q0-34 46-34t46 34V210Z" fill={v.coat} />
      <path d="M-13 34h26v26q-13 12-26 0z" fill={v.skin} />
      <ellipse cy="8" rx="30" ry="36" fill={v.skin} />
      {v.extra === "cap" ? <path d="M-32 -6q0-36 32-36t32 36h14v7h-78z" fill="#26324a" /> : v.extra === "bags" ? <path d="M-33 14q-8-62 33-62t33 62q-8-34-33-34T-33 14Z" fill="#1d1310" /> : <path d="M-31 2q-6-44 31-44T31 2Q18-20 0-20T-31 2Z" fill="#1d1310" />}
      <circle cx="-11" cy="9" r="3.6" fill="#120b08" />
      <circle cx="11" cy="9" r="3.6" fill="#120b08" />
      <path d={v.extra === "cap" ? "M-8 26h16" : "M-10 23q10 10 20 0"} stroke="#120b08" strokeWidth="3" fill="none" strokeLinecap="round" />
      {v.extra === "bags" && <path d="M-58 92h40l-4 60h-32zM18 92h40l-4 60H22z" fill="#c9a06a" stroke="#7a5a2f" strokeWidth="3" />}
      {v.extra === "ball" && <circle cx="30" cy="104" r="20" fill="#e06a3b" stroke="#7a2f14" strokeWidth="3" />}
    </g>
  );
}

export function Door({ onWin }: MachineProps) {
  const [who, setWho] = useState(0);
  const [cam, setCam] = useState(1);
  const [talked, setTalked] = useState(false);
  const [did, setDid] = useState<"open" | "alarm" | null>(null);
  const v = VISITORS[who];
  const sees = cam === v.hole;
  const good = did !== null && (did === "open") === v.let;
  const choose = (what: "open" | "alarm") => {
    setDid(what);
    if ((what === "open") !== v.let) return sfx.wrong();
    sfx.door();
    if (who === VISITORS.length - 1) onWin();
  };
  const holeY = (i: number) => 236 - i * 46;
  return (
    <div>
      <svg viewBox="0 0 400 300" className="block w-full bg-[#33261f]" role="img" aria-label={`The camera is at ${HOLES[cam]}. ${sees ? "You can see a face on the screen." : v.hole > cam ? "You can see a coat. The face is higher up." : "You can see the top of a wall. Whoever it is, they're shorter."}`}>
        <path d="M0 0H400V300H0Z" fill="#40312a" />
        <path d="M0 272H400V300H0Z" fill="#241a15" />
        {/* The door, with its row of holes and the camera on a rail */}
        <rect x="24" y="28" width="118" height="246" fill="#6f4427" stroke="#241a15" strokeWidth="6" />
        <path d="M94 48h32v88H94zM94 158h32v98H94z" fill="#5c371e" />
        {did === "open" && good && <path d="M24 28 62 48V286L24 274Z" fill="#8a5a36" stroke="#241a15" strokeWidth="4" />}
        <rect x="52" y="62" width="10" height="196" rx="5" fill="#241a15" />
        {[0, 1, 2, 3].map((i) => (
          <circle key={i} cx="57" cy={holeY(i)} r="8" fill={i === cam ? "#ffb92e" : "#120c09"} stroke="#a77a52" strokeWidth="3" />
        ))}
        <g style={{ transform: `translateY(${holeY(cam)}px)`, transition: "transform .3s" }}>
          <rect x="66" y="-15" width="38" height="30" rx="4" fill="#c5cef4" stroke="#120c09" strokeWidth="3" />
          <circle cx="66" cy="0" r="9" fill="#0b1230" stroke="#c5cef4" strokeWidth="3" />
        </g>
        <circle cx="130" cy="148" r="6" fill={did === "open" ? "#62d26f" : "#ffb92e"} />
        <path d="M104 120C150 90 150 60 178 60" stroke="#120c09" strokeWidth="5" fill="none" />
        {/* Her screen, over by the bed */}
        <rect x="172" y="26" width="212" height="188" rx="18" fill="#8a5a36" stroke="#241a15" strokeWidth="5" />
        <path d="M204 214v34M352 214v34" stroke="#241a15" strokeWidth="9" />
        <clipPath id="tube">
          <rect x="188" y="42" width="180" height="156" rx="26" />
        </clipPath>
        <g clipPath="url(#tube)">
          <rect x="188" y="42" width="180" height="156" fill="#aebfc7" />
          <g style={{ filter: "grayscale(1) contrast(1.15)" }}>
            <g style={{ transform: `translateY(${120 - (3 - cam) * 88}px)`, transition: "transform .3s" }}>
              <path d="M188 -80H368V560H188Z" fill="#93a3ab" />
              {[-60, 20, 100, 180, 260, 340].map((y) => (
                <path key={y} d={`M188 ${y}h180M${y % 160 ? 230 : 270} ${y}v80M${y % 160 ? 320 : 350} ${y}v80`} stroke="#77868e" strokeWidth="3" />
              ))}
              <g transform={`translate(278 ${(3 - v.hole) * 88})`}>{(did !== "open" || !good) && <Person v={v} />}</g>
            </g>
          </g>
          {Array.from({ length: 20 }, (_, i) => (
            <path key={i} d={`M188 ${44 + i * 8}h180`} stroke="#0b1230" strokeWidth="1.5" opacity="0.16" />
          ))}
        </g>
      </svg>
      <Bench>
        {!did ? (
          <>
            <Dial name="Camera" value={cam} show={sees ? "Got them" : "Up or down?"} min={0} max={3} onChange={(n) => (setCam(n), sfx.tick())} />
            <div className="grid gap-3 sm:grid-cols-3">
              <button type="button" className={key} aria-pressed={talked} onClick={() => (setTalked(true), sfx.snap())}>
                <Mic className="h-5 w-5" aria-hidden /> Who is it?
              </button>
              <button type="button" className={key} disabled={!sees || !talked} onClick={() => choose("open")}>
                <LockOpen className="h-5 w-5" aria-hidden /> Unlock
              </button>
              <button type="button" className={key} disabled={!sees || !talked} onClick={() => choose("alarm")}>
                <BellRing className="h-5 w-5" aria-hidden /> Alarm
              </button>
            </div>
            <Says>{talked ? `“${v.says}”` : "Knock, knock."}{talked && !sees && " But you can't see a face yet."}</Says>
          </>
        ) : (
          <>
            <Says>{good ? v.right : v.wrong}</Says>
            {(!good || who < VISITORS.length - 1) && (
              <button
                type="button"
                className="lula-btn"
                onClick={() => {
                  if (good) {
                    setWho(who + 1);
                    setTalked(false);
                  }
                  setDid(null);
                  sfx.tick();
                }}
              >
                {good ? "Somebody else is knocking" : "Try again"}
              </button>
            )}
          </>
        )}
      </Bench>
    </div>
  );
}
