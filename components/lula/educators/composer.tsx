"use client";

// Where an educator writes a post. What they type shows up on the right the way
// players will see it. Forever Forward reads each one before it goes up.

import { useRouter } from "next/navigation";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { reviewSamplePost, samplePost } from "@/lib/actions/lula-sample";
import { addTutorPost, removeTutorPost } from "@/lib/actions/lula-tutors";
import { bucket, type BucketId } from "@/lib/lula/buckets";
import type { Tutor, TutorPost } from "@/lib/lula/tutors";
import { FeedPost } from "./post";

const KINDS: { id: TutorPost["kind"]; name: string; line: string; title: string; body: string }[] = [
  { id: "challenge", name: "Puzzle", line: "They guess, then see the answer", title: "The two-skate problem", body: "Ask one good question. Leave out the answer." },
  { id: "tip", name: "Tip", line: "One thing that helps", title: "Guess before you solve", body: "Say it like you'd say it out loud." },
  { id: "behind", name: "Behind the scenes", line: "What you're up to", title: "I broke my own robot", body: "Show them people who teach are still learning too." },
];
const box = "mt-1.5 w-full rounded-xl bg-white px-4 py-3 text-lg text-[#0b1230]";

/** `as` is test mode: post as a made-up educator, kept in this computer's memory. */
export function Composer({ tutor, sample }: { tutor: Tutor; sample?: boolean }) {
  const router = useRouter();
  const [kind, setKind] = useState(KINDS[0]);
  const [subject, setSubject] = useState<BucketId>(tutor.subjects[0]);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const puzzle = kind.id === "challenge";
  return (
    <div className="grid items-start gap-8 lg:grid-cols-2">
      <form method="post"
        className="space-y-5"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          const post = { bucket: subject, kind: kind.id, title, body, answer: puzzle ? answer : "" };
          const r = await (sample ? samplePost(tutor.member_id, post) : addTutorPost(post)).catch(() => ({ success: false as const, error: "That didn't go through. Check your connection." }));
          setBusy(false);
          setNote({ ok: r.success, text: r.success ? "Sent. It goes up once Forever Forward reads it." : r.error });
          if (!r.success) return;
          setTitle("");
          setBody("");
          setAnswer("");
          router.refresh();
        }}
      >
        <fieldset>
          <legend className="font-bold">What kind of post?</legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-3">
            {KINDS.map((k) => (
              <button key={k.id} type="button" aria-pressed={kind.id === k.id} onClick={() => setKind(k)} className={cn("min-h-16 rounded-xl px-4 py-2.5 text-left", kind.id === k.id ? "bg-[var(--gold)] text-[#0b1230]" : "bg-[var(--panel)] hover:bg-[var(--line)]")}>
                <strong className="block text-lg">{k.name}</strong>
                <span className="block text-sm leading-snug">{k.line}</span>
              </button>
            ))}
          </div>
        </fieldset>
        {tutor.subjects.length > 1 && (
          <fieldset>
            <legend className="font-bold">Subject</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {tutor.subjects.map((s) => (
                <button key={s} type="button" aria-pressed={subject === s} onClick={() => setSubject(s)} className={cn("min-h-11 rounded-xl px-4 font-bold", subject === s ? "bg-[var(--gold)] text-[#0b1230]" : "bg-[var(--panel)]")}>
                  {bucket(s).name}
                </button>
              ))}
            </div>
          </fieldset>
        )}
        <label className="block font-bold">
          Title
          <input value={title} onChange={(e) => setTitle(e.target.value)} required minLength={3} maxLength={70} placeholder={kind.title} className={box} />
        </label>
        <label className="block font-bold">
          {puzzle ? "The question" : "The post"}
          <textarea value={body} onChange={(e) => setBody(e.target.value)} required minLength={10} maxLength={500} rows={4} placeholder={kind.body} className={box} />
          <span className="mt-1 block text-right text-sm font-medium tabular-nums text-[var(--soft)]">{500 - body.length} letters left</span>
        </label>
        {puzzle && (
          <label className="block font-bold">
            The answer
            <textarea value={answer} onChange={(e) => setAnswer(e.target.value)} required maxLength={300} rows={2} placeholder="Say why, not only what." className={box} />
          </label>
        )}
        {note && (
          <p role={note.ok ? "status" : "alert"} className={cn("text-lg font-bold", !note.ok && "text-[#FFB3A1]")}>
            {note.text}
          </p>
        )}
        <button type="submit" className="lula-btn !min-h-14 text-lg" disabled={busy}>
          {busy ? "Sending" : "Send it in"}
        </button>
        <p className="text-[var(--soft)]">No links, phone numbers or social accounts. Players can&apos;t reply, and families reach you through Forever Forward.</p>
      </form>
      <div>
        <p className="mb-2 font-bold">What players will see</p>
        <FeedPost draft tutor={tutor} post={{ id: "draft", tutor_id: tutor.member_id, bucket: subject, kind: kind.id, title, body, answer, status: "review", created_at: "" }} />
      </div>
    </div>
  );
}

/** An educator's own posts, and where each one is up to. */
export function MyPosts({ posts }: { posts: TutorPost[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  if (!posts.length) return null;
  return (
    <section className="mt-16">
      <h2 className="lula-shout text-3xl">Your posts</h2>
      <ul className="mt-5 divide-y divide-[var(--line)] border-y border-[var(--line)]">
        {posts.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-4">
            <span className="text-lg">
              <strong className="block">{p.title}</strong>
              {p.status === "approved" ? "Up on the feed" : "Waiting for Forever Forward to read it"}
            </span>
            <button
              type="button"
              disabled={busy}
              className="min-h-11 font-bold underline underline-offset-4"
              onClick={async () => {
                setBusy(true);
                await removeTutorPost(p.id).catch(() => null);
                setBusy(false);
                router.refresh();
              }}
            >
              Take it down
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Test mode: be any of the made-up educators, then be the staff who reads it. */
export function TestPosting({ tutors, waiting }: { tutors: Tutor[]; waiting: TutorPost[] }) {
  const router = useRouter();
  const [as, setAs] = useState(tutors[0].member_id);
  const [busy, setBusy] = useState(false);
  const me = tutors.find((t) => t.member_id === as) ?? tutors[0];
  return (
    <details className="mb-10 rounded-2xl border-2 border-[var(--gold)] p-4 sm:p-6" open={waiting.length > 0 || undefined}>
      <summary className="cursor-pointer text-xl font-extrabold">Test mode: post like an educator</summary>
      <label className="mt-5 block max-w-sm font-bold">
        Post as
        <select value={as} onChange={(e) => setAs(e.target.value)} className={box}>
          {tutors.map((t) => (
            <option key={t.member_id} value={t.member_id}>
              {t.display_name}
            </option>
          ))}
        </select>
      </label>
      <div className="mt-6">
        <Composer key={me.member_id} tutor={me} sample />
      </div>
      {waiting.length > 0 && (
        <div className="mt-8 border-t-2 border-[var(--line)] pt-6">
          <h3 className="text-xl font-extrabold">Waiting for Forever Forward to read</h3>
          <ul className="mt-3 space-y-3">
            {waiting.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-3 rounded-xl bg-[var(--panel)] p-4">
                <span className="mr-auto text-lg">
                  <strong>{p.title}</strong>, by {tutors.find((t) => t.member_id === p.tutor_id)?.display_name ?? "a Littles teacher"}
                </span>
                {[true, false].map((ok) => (
                  <button
                    key={String(ok)}
                    type="button"
                    disabled={busy}
                    className={cn("lula-btn", !ok && "lula-btn-quiet")}
                    onClick={async () => {
                      setBusy(true);
                      await reviewSamplePost(p.id, ok).catch(() => null);
                      setBusy(false);
                      router.refresh();
                    }}
                  >
                    {ok ? "Put it up" : "Not this one"}
                  </button>
                ))}
              </li>
            ))}
          </ul>
        </div>
      )}
    </details>
  );
}
