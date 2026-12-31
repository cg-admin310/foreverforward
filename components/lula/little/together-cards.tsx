"use client";

// Things to do away from the screen, with somebody. Open one, do it, talk about it.

import { useState } from "react";
import { Clock } from "lucide-react";
import { TOGETHER, TOGETHER_POINTS, togetherKey } from "@/lib/lula/little/activities";
import { say } from "@/lib/lula/little/say";
import { award, doneOnce, useLula } from "@/lib/lula/progress";
import { sfx } from "@/lib/lula/sound";
import { cn } from "@/lib/utils";
import { Pic } from "./pics";
import { SayButton } from "./say-button";

export function TogetherCards() {
  const [recorded,setRecorded] = useState<string[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const { done: did } = useLula();
  return (
    <ul className="grid items-start gap-5 md:grid-cols-2 lg:grid-cols-3">
      {TOGETHER.map((t) => {
        const on = open === t.id;
        const done = did.includes(togetherKey(t.id));
        return (
          <li key={t.id} className={cn("rounded-[2rem] p-5 sm:p-6", on && "md:col-span-2")} style={{ background: t.color }}>
            <div className="flex items-center gap-4">
              <Pic id={t.pic} className="h-24 w-24 shrink-0" />
              <div className="flex-1">
                <h3 className="text-3xl">{t.name}</h3>
                <p className="mt-1 flex items-center gap-1.5 text-lg font-bold">
                  <Clock className="h-5 w-5" aria-hidden /> About {t.mins} minutes
                </p>
              </div>
            </div>
            <p className="mt-4 text-lg leading-snug">
              <strong>You need:</strong> {t.need}
            </p>
            {on && (
              <div className="mt-5 rounded-[1.6rem] bg-[#fffdf5] p-5 sm:p-6">
                <ol className="space-y-3">
                  {t.steps.map((s, i) => (
                    <li key={s} className="flex items-start gap-4 text-xl leading-snug">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#101d38] text-xl font-bold !text-white">{i + 1}</span>
                      <span className="pt-1.5">{s}</span>
                    </li>
                  ))}
                </ol>
                {t.before && <p className="mt-5 rounded-2xl bg-[#fff0c4] p-4 text-xl leading-snug"><strong>True story:</strong> {t.before}</p>}
                <p className="mt-5 text-xl font-bold">Talk about it: {t.ask}</p>
                <div className="mt-5 flex items-center gap-4">
                  <button
                    type="button"
                    disabled={recorded.includes(t.id)} className={cn("little-btn", done && "little-btn-gold")}
                    onClick={() => {
                      const first = doneOnce(togetherKey(t.id));
                      setRecorded(prev=>[...prev,t.id]);
                      award(t.bucket, first ? TOGETHER_POINTS : 0, { title: t.name, skill: "Together" });
                      sfx.win();
                      say(`You did it! ${t.ask}`);
                    }}
                  >
                    {recorded.includes(t.id) ? "Practice recorded!" : done ? "We did it again!" : "We did it!"}
                  </button>
                  <SayButton text={`${t.name}. You need: ${t.need}. ${t.steps.join(" ")} ${t.before ? `True story. ${t.before} ` : ""}Then talk about it. ${t.ask}`} label={`Read ${t.name} to me`} />
                </div>
              </div>
            )}
            <button type="button" aria-expanded={on} className="little-btn little-btn-plain mt-5" onClick={() => setOpen(on ? null : t.id)}>
              {on ? "Close" : "Show me how"}
              <span className="sr-only">: {t.name}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
