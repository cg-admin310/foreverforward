"use client";

// Three questions the way Sprig asks them: a miss gets a clue and another try,
// and some have no wrong answer. Words and pictures are from the real game.

import { useState } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

const ASKS = [
  {
    img: "/images/experiences/story/storm.webp",
    alt: "A dark, windy sky over the clouds. The whale and Sprig look out at it.",
    ask: "The wind got loud. What do you think comes next?",
    picks: ["A big storm", "They find the baby", "They go home"],
    right: -1,
    yes: "Good thinking! Let's read on and find out.",
    skill: "Making a prediction",
  },
  {
    img: "/images/experiences/story/rope.webp",
    alt: "Gus the shark swims by with a tight rope around his tail.",
    ask: "Why was the shark so upset?",
    picks: ["He wanted to eat", "He was cold", "A rope hurt his tail"],
    right: 2,
    yes: "Yes! He wasn't mean. He was hurting.",
    skill: "Finding the reason",
  },
  {
    img: "/images/experiences/story/friends.webp",
    alt: "The turtle, the shark and Sprig together on the bright reef.",
    ask: "A friend is upset. What could you do?",
    picks: ["Ask what is wrong", "Help them", "Stay close by"],
    right: -1,
    yes: "Those are all good ways to be a friend.",
    skill: "Bringing the story home",
  },
] as const;
const CLUE = "Here's a clue: look at the shark's tail. There's a rope on it, and it's so tight.";

export function StoryAsk() {
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const q = ASKS[at];
  const solved = picked !== null && (q.right < 0 || picked === q.right);
  const last = at === ASKS.length - 1;

  return (
    <div className="grid overflow-hidden rounded-3xl border border-[#CBD2E3] bg-white lg:grid-cols-[1.4fr_1fr]">
      <div className="relative aspect-video lg:aspect-auto lg:min-h-[26rem]">
        <Image key={q.img} src={q.img} alt={q.alt} fill sizes="(min-width: 1024px) 40rem, 100vw" className="object-cover" />
      </div>
      <div className="flex flex-col p-5 sm:p-8">
        <p className="text-sm font-semibold text-[#4A5677]">
          Question {at + 1} of {ASKS.length}
        </p>
        <h3 className="mt-2 text-balance text-2xl font-extrabold tracking-tight text-[#0F1E45]">{q.ask}</h3>
        <ul className="mt-5 grid gap-2">
          {q.picks.map((p, i) => (
            <li key={p}>
              <button
                type="button"
                disabled={solved}
                onClick={() => setPicked(i)}
                className={cn(
                  "min-h-12 w-full rounded-xl border-2 px-4 py-2.5 text-left text-lg font-semibold",
                  solved && picked === i ? "border-[#0B6B58] bg-[#DDF3EC] text-[#07493C]" : "border-[#CBD2E3] text-[#0F1E45] enabled:hover:border-[#0B6B58] disabled:text-[#4A5677]"
                )}
              >
                {p}
              </button>
            </li>
          ))}
        </ul>
        <div role="status" className="mt-5 min-h-24 leading-relaxed text-[#33405F]">
          {solved ? (
            <>
              <p className="font-semibold text-[#07493C]">{q.yes}</p>
              <p className="mt-1">What they just practiced: {q.skill.toLowerCase()}.</p>
            </>
          ) : picked !== null ? (
            <p>{CLUE}</p>
          ) : null}
        </div>
        {solved && (
          <button
            type="button"
            onClick={() => {
              setAt(last ? 0 : at + 1);
              setPicked(null);
            }}
            className="mt-2 min-h-12 self-start rounded-xl bg-[#0F1E45] px-6 font-semibold text-white ff-dark hover:bg-[#1B2D5C]"
          >
            {last ? "Start over" : "Next question"}
          </button>
        )}
      </div>
    </div>
  );
}
