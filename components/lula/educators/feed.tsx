"use client";

// The educators' feed: newest first, one column, and it ends. No counts, no
// replies, nothing plays by itself.

import Link from "next/link";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { BUCKETS, type BucketId } from "@/lib/lula/buckets";
import type { TutorFeedData } from "@/lib/lula/tutors";
import { TutorFace, VideoCard } from "./bits";
import { FeedPost, useSaved } from "./post";

type Show = "all" | "challenge" | "tip" | "behind" | "saved" | "following";
export function Feed({ tutors, posts, videos, canCheer, following }: TutorFeedData & { canCheer: boolean; /** Null when they have no account to follow with. */ following: string[] | null }) {
  const [show, setShow] = useState<Show>("all");
  const [only, setOnly] = useState<BucketId | null>(null);
  const [saved] = useSaved();
  const by = (id: string) => tutors.find((t) => t.member_id === id);
  const all = [...videos.map((v) => ({ at: v.created_at, bucket: v.bucket, who: v.tutor_id, v, p: null })), ...posts.map((p) => ({ at: p.created_at, bucket: p.bucket, who: p.tutor_id, v: null, p }))].sort((a, b) => (a.at < b.at ? 1 : -1));
  const list = all.filter((x) => by(x.who) && (!only || x.bucket === only) && (show === "all" || (show === "saved" ? !!x.p && saved.includes(x.p.id) : show === "following" ? following?.includes(x.who) : x.p?.kind === show)));
  const tabs: [Show, string][] = [["all", "Everything"], ["challenge", "Puzzles"], ["tip", "Tips"], ["behind", "Behind the scenes"], ...(following ? [["following", "People I follow"] as [Show, string]] : []), ["saved", `Saved (${saved.length})`]];
  const people = [...new Map(list.map((x) => [x.who, by(x.who)!])).values()].slice(0, 7);
  return (
    <div className="grid items-start gap-x-12 gap-y-8 lg:grid-cols-[13rem_minmax(0,42rem)_1fr]">
      <div className="lg:sticky lg:top-24">
        <div role="group" aria-label="Show" className="flex flex-wrap gap-1 lg:flex-col">
          {tabs.map(([id, name]) => (
            <button key={id} type="button" aria-pressed={show === id} onClick={() => setShow(id)} className={cn("min-h-12 rounded-xl px-4 text-left text-lg font-bold", show === id ? "bg-[var(--gold)] text-[#0b1230]" : "hover:bg-[var(--panel)]")}>
              {name}
            </button>
          ))}
        </div>
        <div role="group" aria-label="Subject" className="mt-3 flex flex-wrap gap-1 border-t border-[var(--line)] pt-3 lg:mt-5 lg:flex-col lg:pt-5">
          {BUCKETS.map((b) => (
            <button key={b.id} type="button" aria-pressed={only === b.id} onClick={() => setOnly(only === b.id ? null : b.id)} className={cn("min-h-11 rounded-xl px-4 text-left font-bold", only === b.id ? "bg-white text-[#0b1230]" : "text-[var(--soft)] hover:bg-[var(--panel)]")}>
              {b.name}
            </button>
          ))}
        </div>
      </div>
      <div className="space-y-7">
        {list.map((x) => (x.v ? <VideoCard key={x.v.id} video={x.v} tutor={by(x.who)} canCheer={canCheer} /> : <FeedPost key={x.p!.id} post={x.p!} tutor={by(x.who)!} />))}
        <p className="py-8 text-center text-xl font-bold">{list.length ? "That's everything. You're caught up." : show === "saved" ? "Nothing saved yet. Tap the bookmark on a post you want to come back to." : "Nothing here yet."}</p>
      </div>
      {people.length > 0 && (
        <aside className="hidden lg:sticky lg:top-24 xl:block">
          <h2 className="text-xl font-extrabold">Posting lately</h2>
          <ul className="mt-4 space-y-1">
            {people.map((t) => (
              <li key={t.member_id}>
                <Link href={`/lula/educators/${t.slug}`} className="flex items-center gap-3 rounded-xl p-2 hover:bg-[var(--panel)]">
                  <TutorFace tutor={t} size={48} />
                  <span>
                    <strong className="block leading-tight">{t.display_name}</strong>
                    <span className="text-[var(--soft)]">{t.subjects.map((s) => BUCKETS.find((b) => b.id === s)!.name).join(" and ")}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </aside>
      )}
    </div>
  );
}
