"use client";

// Work the sign where two roads cross. First with STOP and GO, then with the
// part Garrett Morgan added.

import { useEffect, useState } from "react";
import { isClear, LINE, MID, startCrossing, stepCrossing, type Crossing, type Go } from "@/lib/lula/crossing";
import { say } from "@/lib/lula/little/say";
import { sfx } from "@/lib/lula/sound";
import { SayButton } from "@/components/lula/little/say-button";

const NEED = 4;
const PAINT = ["#D9503F", "#3FA7C9", "#F6BC3B", "#7A5FC0", "#5E9E4A"];
const ONE = { title: "You work the sign!", line: "The sign only says STOP and GO. Let the cars from the top have a turn." };
const TWO = { title: "Now add his new part.", line: `Get ${NEED} cars across from each side. Stop everybody first. Wait for the middle to be empty. Then let the other side go.` };
const STORY = "This really happened a lot. About 100 years ago in Cleveland, Ohio, a man named Garrett Morgan saw a crash where two roads met. His dad had been enslaved. Garrett grew up free, and he grew up to be an inventor. So he went to work on a better sign.";

function Car({ x, y, down, color, stop, night }: { x: number; y: number; down: boolean; color: string; stop: boolean; night: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${down ? 90 : 0})`}>
      {night && <path d="M17 -7 62 -18V18L17 7Z" fill="#fff1b8" opacity="0.2" />}
      <rect x="-19" y="-12" width="38" height="24" rx="8" fill={color} />
      <rect x="-9" y="-9" width="17" height="18" rx="5" fill="#FFFDF5" opacity="0.85" />
      <circle cx="17" cy="-7" r="3" fill="#FFF1B8" />
      <circle cx="17" cy="7" r="3" fill="#FFF1B8" />
      {stop && <path d="M26 -12l8 -6M28 0h10M26 12l8 6" stroke="#101d38" strokeWidth="4" strokeLinecap="round" />}
    </g>
  );
}
function Sign({ x, y, on }: { x: number; y: number; on: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="-27" y="-14" width="54" height="28" rx="8" fill={on ? "#3E8E41" : "#C23B2C"} stroke="#fff" strokeWidth="3" />
      <text textAnchor="middle" y="6" fontSize="16" fontWeight="700" fill="#fff">
        {on ? "GO" : "STOP"}
      </text>
    </g>
  );
}

/** The crossing itself, drawn from above. */
export function Roads({ c, night = false }: { c: Crossing; night?: boolean }) {
  return (
    <svg viewBox="0 0 340 340" className="block w-full" role="img" aria-label={c.bump ? "Two cars stopped nose to nose in the middle of the crossing" : `Two roads that cross. ${c.go === "h" ? "Cars from the left are going" : c.go === "v" ? "Cars from the top are going" : `Everybody is stopped. The middle is ${isClear(c) ? "empty" : "not empty yet"}`}.`}>
      {night ? (
        <>
          <path d="M0 0H340V340H0Z" fill="#151d47" />
          {[[14, 16, 104, 92], [226, 22, 98, 78], [18, 232, 96, 92], [228, 232, 98, 96]].map(([x, y, w, h], b) => (
            <g key={b}>
              <rect x={x} y={y} width={w} height={h} rx="5" fill="#222d66" />
              {Array.from({ length: 12 }, (_, k) => (
                <rect key={k} x={x + 12 + (k % 4) * 21} y={y + 13 + Math.floor(k / 4) * 25} width="12" height="13" fill={(k * 7 + b * 5) % 3 ? "#ffcf6b" : "#33407f"} />
              ))}
            </g>
          ))}
        </>
      ) : (
        [[50, 55], [280, 60], [60, 285], [285, 285]].map(([x, y]) => <circle key={x + y} cx={x} cy={y} r="30" fill="#6BA648" />)
      )}
      <path d={`M0 ${MID}H340M${MID} 0V340`} stroke={night ? "#0a0f28" : "#5B6478"} strokeWidth="62" />
      <path d={`M0 ${MID + 24}H125M215 ${MID + 24}H340M0 ${MID - 24}H125M215 ${MID - 24}H340M${MID + 24} 0V125M${MID + 24} 215V340M${MID - 24} 0V125M${MID - 24} 215V340`} stroke="#F8E8A8" strokeWidth="2.5" strokeDasharray="10 9" />
      <path d={`M${LINE + 28} ${MID - 27}v54M${MID - 27} ${LINE + 28}h54`} stroke="#fff" strokeWidth="5" />
      {c.h.map((x, i) => (
        <Car night={night} key={`h${i + c.through.h}`} x={x} y={MID} down={false} color={PAINT[(i + c.through.h) % 5]} stop={c.bump && Math.abs(x - MID) < 32} />
      ))}
      {c.v.map((y, i) => (
        <Car night={night} key={`v${i + c.through.v}`} x={MID} y={y} down color={PAINT[(i + c.through.v + 2) % 5]} stop={c.bump && Math.abs(y - MID) < 32} />
      ))}
      <Sign x={96} y={120} on={c.go === "h"} />
      <Sign x={236} y={106} on={c.go === "v"} />
    </svg>
  );
}

export function CrossingTry({ onDone }: { onDone: () => void }) {
  const [part, setPart] = useState<1 | 2>(1);
  const [c, setC] = useState<Crossing>(startCrossing);
  const [bumps, setBumps] = useState(0);
  const won = part === 2 && c.through.h >= NEED && c.through.v >= NEED;
  const still = c.bump || won;

  useEffect(() => {
    if (still) return;
    let last = 0;
    let frame = requestAnimationFrame(function tick(now) {
      const gone = last ? (now - last) / 1000 : 0;
      last = now;
      setC((s) => stepCrossing(s, gone));
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [still]);
  useEffect(() => {
    if (c.bump) {
      sfx.wrong();
      say(part === 1 ? "Beep beep! Too close! That car was still in the middle." : "Beep beep! Somebody was still in the middle. Stop everybody, and wait.");
    }
  }, [c.bump, part]);
  useEffect(() => {
    if (won) {
      sfx.win();
      say("You did it! Everybody got across, and nobody bumped.");
    }
  }, [won]);

  const press = (go: Go) => {
    sfx.tick();
    setC((s) => (s.go === go || s.next ? s : part === 1 ? { ...s, next: go } : { ...s, go }));
  };
  const reset = () => {
    setBumps((n) => n + 1);
    setC(startCrossing());
  };
  const seen = part === 1 && c.bump && bumps > 0;
  const now = part === 1 ? ONE : TWO;
  const clear = isClear(c);

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1.1fr_1fr] lg:gap-10">
      <div>
      <div className="little-card mx-auto w-full max-w-lg overflow-hidden lg:max-w-none" style={{ background: "#A5CF78" }}>
        <Roads c={c} />
      </div>
        {!seen && !won && (
          <div className="mx-auto max-w-lg lg:max-w-none">
            {!c.bump && (
              <div className="mt-5 flex flex-wrap gap-3">
                {part === 1 ? (
                  <button type="button" className="little-btn" disabled={c.go === "v" || !!c.next} onClick={() => press("v")}>
                    Top cars, go!
                  </button>
                ) : (
                  <>
                    <button type="button" className="little-btn little-btn-gold" aria-pressed={c.go === "none"} onClick={() => press("none")}>
                      Everybody stop
                    </button>
                    <button type="button" className="little-btn little-btn-plain" aria-pressed={c.go === "h"} onClick={() => press("h")}>
                      Left cars, go
                    </button>
                    <button type="button" className="little-btn little-btn-plain" aria-pressed={c.go === "v"} onClick={() => press("v")}>
                      Top cars, go
                    </button>
                  </>
                )}
              </div>
            )}
            <div className="mt-5 min-h-8 text-xl font-bold leading-snug" aria-live="polite">
              {c.bump ? (part === 1 ? "Beep beep! Too close! That car was still in the middle." : "Beep beep! Somebody was still in the middle. Stop everybody, and wait.") : part === 2 && c.go === "none" ? (clear ? "The middle is empty. Who goes next?" : "Wait for it...") : null}
            </div>
            {c.bump && (
              <button type="button" className="little-btn mt-4" onClick={reset}>
                Try again
              </button>
            )}
          </div>
        )}
      </div>

      <div>
        <div className="flex items-start gap-3">
          <h3 className="flex-1 text-2xl font-bold sm:text-3xl">{seen ? "It happened again!" : now.title}</h3>
          <SayButton text={seen ? STORY : `${now.title} ${now.line}`} label="Hear it" />
        </div>
        {seen ? (
          <>
            <p className="mt-3 text-xl leading-snug">{STORY}</p>
            <button
              type="button"
              className="little-btn mt-6"
              onClick={() => {
                setPart(2);
                setC(startCrossing());
                sfx.tick();
                say(`${TWO.title} ${TWO.line}`);
              }}
            >
              Try his sign
            </button>
          </>
        ) : won ? (
          <>
            <p className="mt-3 text-xl font-bold leading-snug" aria-live="polite">
              You did it! Everybody got across, and nobody bumped.
            </p>
            <button type="button" className="little-btn mt-6" onClick={onDone}>
              So what did he add?
            </button>
          </>
        ) : (
          <>
            <p className="mt-3 text-xl leading-snug">{now.line}</p>
            {part === 2 && (
              <p className="mt-3 text-xl font-bold">
                From the left: {Math.min(NEED, c.through.h)} of {NEED}. From the top: {Math.min(NEED, c.through.v)} of {NEED}.
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
