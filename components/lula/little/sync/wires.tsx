"use client";
import { finishSyncTask } from "@/lib/lula/little/sync-learning";

// Get the block online: run the cables, send a message, then find the outage.
// It's a network engineer's whole job, small. The lights already work. What's
// missing is the internet. Nobody can lose.

import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { say } from "@/lib/lula/little/say";
import { sfx } from "@/lib/lula/sound";
import { OrFlat } from "./or-flat";
import { Line, Steps, useToy } from "./toy-kit";

const Block = dynamic(() => import("./block"), { ssr: false });
/** Each place, what loads there the moment it's online, and what they send. */
const PLACES = [
  { name: "library", got: "Homework help!", hi: "New books are in!" },
  { name: "rec center", got: "Game's streaming!", hi: "Open gym tonight!" },
  { name: "house", got: "Video call!", hi: "Come sit on the porch!" },
  { name: "greenhouse", got: "Weather report!", hi: "Tomatoes are ripe!" },
  { name: "music studio", got: "Song uploaded!", hi: "I made a new beat!" },
  { name: "row house", got: "Movie night!", hi: "Who wants to race?" },
];
const BACK = ["On my way!", "Yes!", "Save me one!", "Me too!", "Let's go!", "I'm in!"];
/** One message, all the way there. Matches the trip in block.tsx. */
const THERE = 2100;

export function Wires({ flat }: { flat: React.ReactNode }) {
  const { can, calm, awake, ready, boxRef, onReady, later, forget } = useToy();
  const [on, setOn] = useState<number[]>([]);
  const [fresh, setFresh] = useState<number | null>(null);
  const [mail, setMail] = useState<{ from: number; key: number } | null>(null);
  const [sent, setSent] = useState(0);
  const [landed, setLanded] = useState(false);
  const [loose, setLoose] = useState<number | null>(null);
  const [fixed, setFixed] = useState(false);
  const [oops, setOops] = useState(false);
  const spotsRef = useRef<(HTMLElement | null)[]>([]);
  if (can === false) return flat;

  const full = on.length === PLACES.length;
  const step = !full ? 0 : loose === null && !fixed ? 1 : 2;
  const tap = (i: number) => {
    if (fixed) return;
    if (!on.includes(i)) {
      setOn([...on, i]);
      setFresh(i);
      later(1900, () => setFresh((f) => (f === i ? null : f)));
      if (on.length < PLACES.length - 1) return sfx.right();
      sfx.win();
      finishSyncTask("wires","3D");
      return say("The whole block is online! Tap a place to send a message.");
    }
    if (loose !== null) {
      if (i !== loose) {
        setOops(true);
        return sfx.wrong();
      }
      setLoose(null);
      setFixed(true);
      finishSyncTask("repair","3D");
      sfx.win();
      return say("Back online! You built a network, you used it, and you fixed it.");
    }
    if (!full) return sfx.tick();
    if (mail && !landed) return;
    forget();
    setFresh(null);
    setMail({ from: i, key: (mail?.key ?? 0) + 1 });
    setLanded(false);
    setSent(sent + 1);
    sfx.tick();
    later(calm ? 0 : THERE, () => {
      setLanded(true);
      sfx.right();
    });
    // After a couple of messages, one cable comes out.
    if (sent + 1 >= 2)
      later(THERE + 2800, () => {
        const out = (i + 2) % PLACES.length;
        setMail(null);
        setLoose(out);
        setOops(false);
        sfx.wrong();
        say(`Uh-oh. The ${PLACES[out].name} lost its internet. Tap it to plug the cable back in.`);
      });
  };
  const again = () => {
    forget();
    setOn([]);
    setFresh(null);
    setMail(null);
    setSent(0);
    setLoose(null);
    setFixed(false);
    setOops(false);
  };
  const line = fixed
    ? "You built a network, you used it, and you fixed it!"
    : loose !== null
      ? oops
        ? "That one still has Wi-Fi. Look for the one that lost it!"
        : "Uh-oh, an outage! Which place lost its Wi-Fi?"
      : full
        ? sent
          ? landed
            ? "The packets came back together at every place. Send one more!"
            : "Your message got cut into little pieces called packets. There they go!"
          : "The whole block is online! Tap a place to send a message."
        : on.length
          ? `${on.length} of ${PLACES.length} are online. Keep going!`
          : "Nobody can get online. Tap a building to run its cable.";
  return (
    <div ref={boxRef} className="toy toy-block">
      <Steps names={["Run the cables", "Send a message", "Fix the outage"]} at={step} done={fixed} />
      <div className="relative h-[21rem] sm:h-[30rem]">
        <OrFlat flat={flat}>{can && <Block on={on} loose={loose} mail={mail} still={calm} awake={awake} spotsRef={spotsRef} onReady={onReady} />}</OrFlat>
        {ready &&
          PLACES.map((p, i) => {
            const up = on.includes(i) && loose !== i;
            const talks = mail && loose === null ? (i === mail.from ? p.hi : landed ? BACK[(i + mail.key) % BACK.length] : null) : fresh === i ? p.got : null;
            return (
              <button key={p.name} ref={(b) => void (spotsRef.current[i] = b)} type="button" className="toy-spot" aria-label={`The ${p.name}. ${up ? "Online" : loose === i ? "It lost its internet" : "No internet yet"}`} onClick={() => tap(i)}>
                {!up && (
                  <span className={cn("toy-plug", loose === i && "is-loose")} aria-hidden>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.600" strokeLinecap="round">
                      <path d="M3 9.500a13 13 0 0 1 18 0M6.500 13.300a8 8 0 0 1 11 0M12 18h.01" opacity=".55" />
                      <path d="M4 20 20 4" stroke="#ff7a59" strokeWidth="3.400" />
                    </svg>
                  </span>
                )}
                {talks && (
                  <span key={`${mail?.key}-${talks}`} className="toy-talk" data-from={!mail || i === mail.from} data-side={i === 4 ? "left" : i === 1 ? "right" : undefined} aria-hidden>
                    {talks}
                  </span>
                )}
              </button>
            );
          })}
      </div>
      <Line go={fixed && "Do it again"} onGo={again}>
        {line}
      </Line>
    </div>
  );
}
