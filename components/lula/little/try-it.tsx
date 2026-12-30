"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { say } from "@/lib/lula/little/say";
import { sfx } from "@/lib/lula/sound";
import { SayButton } from "./say-button";

/** Something a teacher made: do it for real, then flip the card. */
export function TryIt({ title, body, answer, image }: { title: string; body: string; answer: string; image?: { src: string; alt: string } }) {
  const [open, setOpen] = useState(false);
  return (
    <section className={cn("rounded-[2.4rem] bg-[var(--c)] p-6 sm:p-9", image && "grid items-center gap-x-9 gap-y-6 lg:grid-cols-[1.15fr_1fr]")}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {image && <img src={image.src} alt={image.alt} width={1448} height={1086} loading="lazy" className="h-auto w-full rounded-[1.8rem] border-8 border-[#fffdf5]" />}
      <div>
      <div className="flex items-start gap-4">
        <h2 className="flex-1 text-4xl sm:text-5xl">{title}</h2>
        <SayButton text={`${title}. ${body}`} label="Read this to me" />
      </div>
      <p className="mt-3 max-w-3xl text-2xl leading-snug">{body}</p>
      <div className="mt-6" aria-live="polite">
        {open ? (
          <p className="lula-pop little-card max-w-3xl p-5 text-2xl font-bold leading-snug">{answer}</p>
        ) : (
          <button
            type="button"
            className="little-btn"
            onClick={() => {
              setOpen(true);
              sfx.right();
              say(answer);
            }}
          >
            I tried it! Tell me
          </button>
        )}
      </div>
      </div>
    </section>
  );
}
