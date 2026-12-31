"use client";

// A short film of the real game, cut into chapters. Tap a chapter and the film
// jumps there; the words beside it follow along. Silent. It loads near the
// screen, plays only while visible, always has a pause button, and waits for a
// tap when someone asks for less motion.

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";

export interface Chapter {
  /** Seconds into the film. */
  at: number;
  title: string;
  body: string;
}

export function GameFilm({ src, poster, label, chapters }: { src: string; poster: string; label: string; chapters: readonly Chapter[] }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [near, setNear] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [now, setNow] = useState(0);
  /** Someone pressed pause, or wants less motion: scrolling must not start it again. */
  const hold = useRef(false);
  const seek = useRef<number | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    hold.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setNear(true);
          if (!hold.current) el.play().catch(() => {});
        } else el.pause();
      },
      { threshold: 0.2 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!near || !el) return;
    el.load();
    if (!hold.current) el.play().catch(() => {});
  }, [near]);

  const start = () => {
    hold.current = false;
    setNear(true);
    ref.current?.play().catch(() => {});
  };
  const jump = (i: number) => {
    const el = ref.current;
    if (!el) return;
    setNow(i);
    if (el.readyState > 0) el.currentTime = chapters[i].at;
    else seek.current = chapters[i].at;
    start();
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[1.75fr_1fr] lg:gap-8">
      <div className="relative aspect-video self-start overflow-hidden rounded-2xl bg-black">
        <video
          ref={ref}
          className="h-full w-full"
          poster={poster}
          muted
          loop
          playsInline
          preload="none"
          aria-label={label}
          onLoadedMetadata={(e) => {
            if (seek.current !== null) e.currentTarget.currentTime = seek.current;
            seek.current = null;
          }}
          onTimeUpdate={(e) => {
            const t = e.currentTarget.currentTime + 0.05;
            setNow(Math.max(0, chapters.findLastIndex((c) => c.at <= t)));
          }}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
        >
          {near && (
            <>
              <source src={`${src}.webm`} type="video/webm" />
              <source src={`${src}.mp4`} type="video/mp4" />
            </>
          )}
        </video>
        <button
          type="button"
          onClick={() => {
            if (playing) {
              hold.current = true;
              ref.current?.pause();
            } else start();
          }}
          aria-label={playing ? "Pause the film" : "Play the film"}
          className="absolute bottom-3 right-3 flex h-12 w-12 items-center justify-center rounded-full bg-black/70 text-white ring-1 ring-white/50 hover:bg-black"
        >
          {playing ? <Pause className="h-5 w-5" aria-hidden /> : <Play className="h-5 w-5" aria-hidden />}
        </button>
      </div>

      <ol className="grid content-start gap-1">
        {chapters.map((c, i) => (
          <li key={c.title}>
            <button
              type="button"
              onClick={() => jump(i)}
              aria-current={i === now ? "step" : undefined}
              className={cn("min-h-12 w-full rounded-xl border-l-4 px-4 py-2.5 text-left", i === now ? "border-[#F2A93B] bg-white/10" : "border-white/20 hover:bg-white/5")}
            >
              <span className="block text-lg font-bold text-[#F5F7FC]">{c.title}</span>
              {i === now && <span className="mt-1 block leading-relaxed text-[#D6DCEC]">{c.body}</span>}
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
