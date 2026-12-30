"use client";

// Small pieces every educator page uses: a face, a video and a follow button.

import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { Heart, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { cheer, follow } from "@/lib/actions/lula-media";
import { bucket } from "@/lib/lula/buckets";
import type { Tutor, TutorVideo } from "@/lib/lula/tutors";

const length = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export function TutorFace({ tutor, size = 56 }: { tutor: Pick<Tutor, "display_name" | "color" | "photo">; size?: number }) {
  const letters = tutor.display_name.split(/\s+/).filter((w) => !/^(mr|ms|mrs|mx|dr|coach)\.?$/i.test(w)).map((w) => w[0]).slice(0, 2).join("");
  // eslint-disable-next-line @next/next/no-img-element
  if (tutor.photo) return <img src={tutor.photo} alt="" width={size} height={size} className="shrink-0 rounded-full object-cover" style={{ width: size, height: size, background: tutor.color }} />;
  return (
    <span aria-hidden className="lula-shout inline-flex shrink-0 items-center justify-center rounded-full text-[var(--ink)]" style={{ background: tutor.color, width: size, height: size, fontSize: size * 0.36 }}>
      {(letters || tutor.display_name[0]).toUpperCase()}
    </span>
  );
}
function Byline({ tutor }: { tutor?: Tutor }) {
  if (!tutor) return null;
  return (
    <Link href={`/lula/educators/${tutor.slug}`} className="flex items-center gap-3 px-4 py-3 hover:underline">
      <TutorFace tutor={tutor} size={40} />
      <span className="font-bold">{tutor.display_name}</span>
    </Link>
  );
}

/** Nothing plays until somebody presses play, and nothing plays next. */
export function VideoCard({ video: v, tutor, cheered = false, canCheer = false, tall }: { video: TutorVideo; tutor?: Tutor; cheered?: boolean; canCheer?: boolean; tall?: boolean }) {
  const [on, setOn] = useState(false);
  const [mine, setMine] = useState(cheered);
  const count = (v.cheers ?? 0) + (mine === cheered ? 0 : mine ? 1 : -1);
  return (
    <article className="overflow-hidden rounded-2xl bg-[var(--panel)]">
      <Byline tutor={tutor} />
      {on ? (
        // What they say is typed out below the video.
         
        <video src={v.src} poster={v.poster} controls autoPlay playsInline controlsList="nodownload" className="aspect-video w-full bg-black object-contain" />
      ) : (
        <button type="button" onClick={() => setOn(true)} aria-label={`Play ${v.title}, ${length(v.seconds)}`} className="group relative block aspect-video w-full overflow-hidden" style={{ background: bucket(v.bucket).color }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {v.poster && <img src={v.poster} alt="" className="absolute inset-0 h-full w-full object-cover" />}
          <span className={cn("absolute inset-0 m-auto flex items-center justify-center rounded-full bg-[var(--gold)] text-[var(--ink)] transition-transform group-hover:scale-110", tall ? "h-24 w-24" : "h-16 w-16")}>
            <Play className={tall ? "h-11 w-11" : "h-8 w-8"} fill="currentColor" aria-hidden />
          </span>
          <span className="absolute bottom-3 right-3 rounded-md bg-[var(--deep)] px-2 py-1 text-sm font-bold tabular-nums">{length(v.seconds)}</span>
        </button>
      )}
      <div className="p-5">
        <div className="flex items-start justify-between gap-4">
          <h3 className={cn("font-extrabold leading-tight", tall ? "text-3xl" : "text-xl")}>{v.title}</h3>
          <button
            type="button"
            disabled={!canCheer}
            aria-pressed={mine}
            aria-label={`Cheer. ${count} so far`}
            title={canCheer ? undefined : "Sign in to cheer"}
            onClick={() => {
              setMine(!mine);
              void cheer(v.id, !mine).then((r) => !r.success && setMine(mine));
            }}
            className={cn("inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl px-2.5 font-bold tabular-nums", mine && "text-[#FF8FC0]")}
          >
            <Heart className="h-6 w-6" fill={mine ? "currentColor" : "none"} aria-hidden /> {count}
          </button>
        </div>
        {v.line && <p className="mt-2 text-lg leading-relaxed text-[var(--soft)]">{v.line}</p>}
        {v.words && (
          <details className="mt-3">
            <summary className="cursor-pointer py-1.5 font-semibold underline underline-offset-4">Read it instead</summary>
            <p className="mt-2 whitespace-pre-wrap text-lg leading-relaxed">{v.words}</p>
          </details>
        )}
      </div>
    </article>
  );
}

export function FollowButton({ tutorId, followers, following, canFollow }: { tutorId: string; followers: number; following: boolean; canFollow: boolean }) {
  const [on, setOn] = useOptimistic(following);
  const [, go] = useTransition();
  const count = followers + (on === following ? 0 : on ? 1 : -1);
  return (
    <div className="flex flex-wrap items-center gap-4">
      {canFollow && (
        <button
          type="button"
          aria-pressed={on}
          className={cn("lula-btn text-lg", on && "lula-btn-quiet")}
          onClick={() =>
            go(async () => {
              setOn(!on);
              await follow(tutorId, !on);
            })
          }
        >
          {on ? "Following" : "Follow"}
        </button>
      )}
      {count > 0 && (
        <p className="text-lg font-bold">
          {count} {count === 1 ? "player follows" : "players follow"} them
        </p>
      )}
    </div>
  );
}
