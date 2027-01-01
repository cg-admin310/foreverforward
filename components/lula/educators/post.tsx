"use client";

// One post from an educator, and the guess-first box that makes a puzzle a puzzle.

import Link from "next/link";
import { useId, useState, useSyncExternalStore } from "react";
import { Bookmark } from "lucide-react";
import { cn } from "@/lib/utils";
import { bucket } from "@/lib/lula/buckets";
import type { Tutor, TutorPost } from "@/lib/lula/tutors";
import { TutorFace } from "./bits";

export const KIND = { tip: "Tip", challenge: "Try this", behind: "Behind the scenes" } as const;
const day = (d: string) => new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "America/Los_Angeles" });

// Saved posts stay on this device. Nobody else can see them.
const KEY = "lula:saved-posts";
const told = new Set<() => void>();
const read = () => {
  try {
    return localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
};
export function useSaved(): [string[], (id: string) => void] {
  const raw = useSyncExternalStore((l) => (told.add(l), () => void told.delete(l)), read, () => "");
  const ids = raw ? raw.split(",") : [];
  return [
    ids,
    (id) => {
      try {
        localStorage.setItem(KEY, (ids.includes(id) ? ids.filter((x) => x !== id) : [id, ...ids].slice(0, 200)).join(","));
      } catch {
        // Private browsing: there's just nothing to remember.
      }
      told.forEach((l) => l());
    },
  ];
}

/** Say what you think before you see the answer. Nobody grades it, and it goes nowhere. */
export function Guess({ answer, color, big }: { answer: string; color: string; big?: boolean }) {
  const [text, setText] = useState("");
  const [shown, setShown] = useState(false);
  const id = useId();
  return (
    <div aria-live="polite" className={cn("mt-5", big && "text-xl")}>
      {shown ? (
        <div className="lula-pop grid gap-3 sm:grid-cols-2">
          {text.trim() && (
            <p className="rounded-xl bg-white p-4 text-[#0b1230]">
              <strong className="block">You said</strong>
              {text.trim()}
            </p>
          )}
          <p className={cn("rounded-xl p-4 text-[#0b1230]", !text.trim() && "sm:col-span-2")} style={{ background: color }}>
            <strong className="block">The answer</strong>
            {answer}
          </p>
        </div>
      ) : (
        <form method="post"
          className="flex flex-wrap gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            setShown(true);
          }}
        >
          <label htmlFor={id} className="sr-only">
            Your guess
          </label>
          <input id={id} value={text} onChange={(e) => setText(e.target.value)} maxLength={140} autoComplete="off" placeholder="What's your guess?" className="min-h-13 min-w-0 flex-1 basis-52 rounded-xl bg-white px-4 text-lg text-[#0b1230]" />
          <button type="submit" className="min-h-13 rounded-xl px-5 text-lg font-extrabold text-[#0b1230]" style={{ background: color }}>
            {text.trim() ? "Check it" : "Show the answer"}
          </button>
        </form>
      )}
    </div>
  );
}

/** `draft` shows what a post will look like while an educator is still writing it. */
export function FeedPost({ post, tutor, draft }: { post: TutorPost; tutor: Tutor; draft?: boolean }) {
  const [saved, save] = useSaved();
  const kept = saved.includes(post.id);
  const face = (
    <>
      <TutorFace tutor={tutor} size={52} />
      <span className="min-w-0">
        <strong className="block text-lg leading-tight">{tutor.display_name}</strong>
        <span className="text-[var(--soft)]">
          {bucket(post.bucket).name}, {draft ? "now" : day(post.created_at)}
          {tutor.sample && ", sample"}
        </span>
      </span>
    </>
  );
  return (
    <article className="feed-post" style={{ "--c": tutor.color, "--b": tutor.color2 } as React.CSSProperties} data-kind={post.kind}>
      <header className="flex items-center gap-3 p-4 sm:px-6">
        {draft ? <span className="flex min-w-0 flex-1 items-center gap-3">{face}</span> : <Link href={`/lula/educators/${tutor.slug}`} className="flex min-w-0 flex-1 items-center gap-3 underline-offset-4 hover:underline">{face}</Link>}
        {!draft && (
          <button type="button" aria-pressed={kept} aria-label={kept ? `Unsave ${post.title}` : `Save ${post.title}`} onClick={() => save(post.id)} className="grid h-12 w-12 shrink-0 place-items-center rounded-full hover:bg-[var(--line)]">
            <Bookmark className={cn("h-6 w-6", kept && "text-[var(--gold)]")} fill={kept ? "currentColor" : "none"} aria-hidden />
          </button>
        )}
      </header>
      {post.image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={post.image.src} alt={post.image.alt} width={1448} height={1086} loading="lazy" className="block h-auto w-full" />
      )}
      <div className="feed-body">
        <p className="feed-kind">{KIND[post.kind]}</p>
        <h3 className="lula-shout mt-3 text-3xl [overflow-wrap:anywhere] sm:text-5xl">{post.title || "Your title"}</h3>
        <p className="mt-4 whitespace-pre-wrap text-lg leading-relaxed [overflow-wrap:anywhere] sm:text-xl sm:leading-relaxed">{post.body || "What you want them to know, try or see."}</p>
        {post.kind === "challenge" && (post.answer || draft) && <Guess key={draft ? "draft" : post.id} answer={post.answer || "Your answer shows here."} color={tutor.color} />}
      </div>
    </article>
  );
}
