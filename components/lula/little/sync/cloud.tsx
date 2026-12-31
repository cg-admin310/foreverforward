"use client";
import { finishSyncTask } from "@/lib/lula/little/sync-learning";

// Save it to the cloud: the cloud is buildings full of computers, and a good one
// keeps more than one copy. Spill the juice, lose a data center, and it's all
// still there.

import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { say } from "@/lib/lula/little/say";
import { sfx } from "@/lib/lula/sound";
import { OrFlat } from "./or-flat";
import { Line, Steps, useToy } from "./toy-kit";

const Scene = dynamic(() => import("./cloud-scene"), { ssr: false });
const THINGS = ["drawing", "song", "story"];

export function Cloud({ flat }: { flat: React.ReactNode }) {
  const { can, calm, awake, ready, boxRef, onReady } = useToy();
  const [up, setUp] = useState<number[]>([]);
  const [step, setStep] = useState<"save" | "spill" | "back">("save");
  const [from, setFrom] = useState<number | null>(null);
  const [oops, setOops] = useState(false);
  const spotsRef = useRef<(HTMLElement | null)[]>([]);
  if (can === false) return flat;
  const full = up.length === THINGS.length;
  const send = (i: number) => {
    if (up.includes(i)) return;
    setUp([...up, i]);
    if (up.length < THINGS.length - 1) return sfx.right();
    sfx.win();
    say("Everything has three copies now. The cloud is really big buildings full of computers.");
  };
  const ask = (i: number) => {
    if (step !== "spill") return;
    if (i === 0) {
      setOops(true);
      return sfx.wrong();
    }
    setFrom(i);
    setStep("back");
    finishSyncTask("cloud","3D");
    sfx.win();
    say("Got it all back! That's why cloud engineers keep more than one copy.");
  };
  return (
    <div ref={boxRef} className="toy toy-sky">
      <Steps names={["Save copies", "Uh-oh!", "Get it back"]} at={step === "save" ? 0 : step === "spill" ? 1 : 2} done={step === "back"} />
      <div className="relative h-[22rem] sm:h-[31rem]">
        <OrFlat flat={flat}>{can && <Scene up={up} step={step} from={from} spotsRef={spotsRef} still={calm} awake={awake} onReady={onReady} />}</OrFlat>
        {ready &&
          [...THINGS, ...THINGS].map((t, i) => {
            const thing = i < 3;
            const live = thing ? step === "save" && !up.includes(i) : step === "spill";
            return (
              <button
                key={i}
                ref={(b) => void (spotsRef.current[i] = b)}
                type="button"
                disabled={!live}
                className="toy-spot toy-pick"
                data-thing={thing}
                aria-label={thing ? (up.includes(i) ? `The ${t} is saved in three places` : `Save copies of the ${t}`) : `Data center ${i - 2}. ${i === 3 && step !== "save" ? "It's down" : "It's on"}`}
                onClick={() => (thing ? send(i) : ask(i - 3))}
              />
            );
          })}
      </div>
      <Line
        go={full && step === "save" ? "Uh-oh, juice!" : step === "back" && "Do it again"}
        onGo={() => {
          if (step === "save") {
            setStep("spill");
            setOops(false);
            sfx.wrong();
            return say("The tablet got soaked! And one data center went down. Tap one that's still on.");
          }
          setStep("save");
          setUp([]);
          setFrom(null);
        }}
      >
        {step === "back"
          ? "New tablet, and nothing got lost. That's why you keep more than one copy!"
          : step === "spill"
            ? oops
              ? "That data center is dark. Try one with its lights on!"
              : "The tablet got soaked, and one data center went down! Tap one that's still on."
            : full
              ? "Three copies each! The cloud is really buildings full of computers, called data centers."
              : up.length
                ? "It got copied to three data centers. Send the next one!"
                : "Tap each thing on the tablet to send copies up."}
      </Line>
    </div>
  );
}
