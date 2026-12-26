"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { Heart, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { cheer, follow } from "@/lib/actions/lula-media";
import { BUCKETS, bucket, type BucketId } from "@/lib/lula/buckets";
import type { Tutor, TutorFeedData, TutorPost, TutorVideo } from "@/lib/lula/tutors";

const KIND = { tip: "Tip", challenge: "Try this", behind: "Behind the scenes" };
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
    <Link href={`/lula/tutors/${tutor.slug}`} className="flex items-center gap-3 px-4 py-3 hover:underline">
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
      <p className="text-lg font-bold">
        {count} {count === 1 ? "player follows" : "players follow"} them
      </p>
    </div>
  );
}

export function PostCard({ post, tutor }: { post: TutorPost; tutor?: Tutor }) {
  const [shown, setShown] = useState(false);
  const b = bucket(post.bucket);
  return (
    <article className="overflow-hidden rounded-2xl bg-[var(--panel)]">
      <Byline tutor={tutor} />
      <div className="flex min-h-56 flex-col justify-between gap-8 p-6 text-[var(--ink)]" style={{ background: b.color }}>
        <p className="font-bold">
          {KIND[post.kind]}, {b.name}
        </p>
        <h3 className="lula-shout text-3xl">{post.title}</h3>
      </div>
      <div className="p-5">
        <p className="whitespace-pre-wrap text-lg leading-relaxed">{post.body}</p>
        {post.answer &&
          (shown ? (
            <p className="lula-pop mt-4 rounded-xl bg-white p-4 text-lg font-semibold text-[var(--ink)]">{post.answer}</p>
          ) : (
            <button type="button" className="lula-btn mt-4" onClick={() => setShown(true)}>
              Show the answer
            </button>
          ))}
      </div>
    </article>
  );
}

export function TutorFeed({ tutors, posts, videos, canCheer }: TutorFeedData & { canCheer: boolean }) {
  const [only, setOnly] = useState<BucketId | null>(null);
  const people = tutors.filter((t) => !only || t.subjects.includes(only));
  const feed = [...videos.map((v) => ({ at: v.created_at, bucket: v.bucket, tutor: v.tutor_id, v, p: null })), ...posts.map((p) => ({ at: p.created_at, bucket: p.bucket, tutor: p.tutor_id, v: null, p }))]
    .filter((x) => !only || x.bucket === only)
    .sort((a, b) => (a.at < b.at ? 1 : -1));
  const by = (id: string) => tutors.find((t) => t.member_id === id);
  return (
    <div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Subject">
        {[null, ...BUCKETS].map((b) => (
          <button key={b?.id ?? "all"} type="button" aria-pressed={only === (b?.id ?? null)} onClick={() => setOnly(b?.id ?? null)} className="min-h-12 rounded-xl px-4 font-bold" style={only === (b?.id ?? null) ? { background: b?.color ?? "#fff", color: "#0F1E45" } : { background: "var(--panel)" }}>
            {b?.name ?? "Everyone"}
          </button>
        ))}
      </div>
      <ul className="mt-8 flex gap-5 overflow-x-auto pb-4">
        {people.map((t) => (
          <li key={t.member_id} className="w-32 shrink-0 text-center">
            <Link href={`/lula/tutors/${t.slug}`} className="block font-bold leading-tight hover:underline">
              <span className="inline-block rounded-full border-4 p-1" style={{ borderColor: t.color }}>
                <TutorFace tutor={t} size={96} />
              </span>
              <span className="mt-2 block">{t.display_name}</span>
            </Link>
          </li>
        ))}
      </ul>
      {people.length === 0 && <p className="text-lg text-[var(--soft)]">No {only && bucket(only).name} tutors yet.</p>}
      <div className={cn("mt-8 grid items-start gap-6", feed.length > 1 && "md:grid-cols-2")}>
        {feed.map((x) => (x.v ? <VideoCard key={x.v.id} video={x.v} tutor={by(x.tutor)} canCheer={canCheer} /> : <PostCard key={x.p!.id} post={x.p!} tutor={by(x.tutor)} />))}
      </div>
      {feed.length > 0 && <p className="mt-10 text-center text-lg font-semibold text-[var(--soft)]">That&apos;s everything. You&apos;re caught up.</p>}
    </div>
  );
}
