"use client";

// A short, silent looping clip (lab footage on Proving Ground). It only loads
// once it's near the screen, plays only while visible, and for anyone who asks
// for less motion it shows the still poster with a play button instead of
// autoplaying. No sound, ever: the clips have none.

import { useEffect, useRef, useState } from "react";
import { Play } from "lucide-react";
import { cn } from "@/lib/utils";

export function LoopVideo({
  src,
  poster,
  label,
  className,
}: {
  /** Path without extension: `${src}.webm` and `${src}.mp4` are both served. */
  src: string;
  poster: string;
  /** What the clip shows, for screen readers. */
  label: string;
  className?: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [near, setNear] = useState(false);
  const [reduce, setReduce] = useState(false);
  const [playing, setPlaying] = useState(false);
  const visible = useRef(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduce(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window)) {
      queueMicrotask(() => setNear(true));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        const e = entries[0];
        visible.current = e.isIntersecting;
        if (e.isIntersecting) setNear(true);
        // Play while on screen (unless the visitor asked for less motion), pause when it leaves.
        if (!e.isIntersecting) el.pause();
        else if (!reduce) el.play().catch(() => {});
      },
      { rootMargin: "300px 0px", threshold: 0.15 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reduce]);

  // Sources are added only once the clip is near the screen; a video element
  // doesn't notice new <source> children on its own, so load them, then play.
  useEffect(() => {
    const el = ref.current;
    if (!near || !el) return;
    el.load();
    if (!reduce) el.play().catch(() => {});
  }, [near, reduce]);

  return (
    <div className={cn("relative overflow-hidden bg-[#0A1533]", className)}>
      <video
        ref={ref}
        className="h-full w-full object-cover"
        poster={poster}
        muted
        loop
        playsInline
        autoPlay={!reduce}
        preload="none"
        aria-label={label}
        onCanPlay={() => {
          // Start once there's data, if it's on screen and motion is welcome.
          if (!reduce && visible.current) ref.current?.play().catch(() => {});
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
      {reduce && !playing && (
        <button
          type="button"
          onClick={() => ref.current?.play().catch(() => {})}
          className="absolute inset-0 m-auto flex h-14 w-14 items-center justify-center rounded-full bg-black/60 text-white ring-1 ring-white/40 hover:bg-black/75"
          aria-label={`Play: ${label}`}
        >
          <Play className="h-6 w-6" aria-hidden />
        </button>
      )}
    </div>
  );
}
