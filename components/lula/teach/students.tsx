"use client";

import Link from "next/link";
import { useState } from "react";
import { useRun } from "@/components/lula/use-run";
import { box } from "@/components/lula/family/fields";
import { answerParent, endTutoring, inviteFamily, offerToTutor, type Teaching } from "@/lib/actions/lula-tutoring";
import { bucket, BUCKETS, type BucketId } from "@/lib/lula/buckets";
import { gradeName } from "@/lib/lula/school";
import { whenText } from "@/lib/lula/tutoring-shared";

const card = "rounded-2xl bg-[var(--panel)] p-5 sm:p-7";
const link = "min-h-11 font-semibold underline underline-offset-4";

function Invite() {
  const { busy, run, note } = useRun();
  const [email, setEmail] = useState("");
  return (
    <form method="post"
      className={card}
      onSubmit={async (e) => {
        e.preventDefault();
        if (await run(() => inviteFamily(email), "Invited. When they pick you, their kid shows up here.")) setEmail("");
      }}
    >
      <h2 className="text-2xl font-extrabold">Invite a family</h2>
      <p className="mt-1 text-[var(--soft)]">They get an email with what to do. If they don&apos;t have an account yet, it walks them through it.</p>
      <label className="mt-4 block font-semibold">
        Parent or guardian&apos;s email
        <input type="email" required maxLength={200} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="off" className={box} />
      </label>
      <button type="submit" className="lula-btn mt-5" disabled={busy}>
        {busy ? "Sending…" : "Send the invitation"}
      </button>
      {note}
    </form>
  );
}

function Offer({ kids }: { kids: Teaching["inClass"] }) {
  const { busy, run, note } = useRun();
  const [kid, setKid] = useState(kids[0].id);
  const [area, setArea] = useState<BucketId>("math");
  return (
    <form method="post"
      className={card}
      onSubmit={(e) => {
        e.preventDefault();
        void run(() => offerToTutor(kid, area), "Asked. Their parent gets an email and decides.");
      }}
    >
      <h2 className="text-2xl font-extrabold">Tutor a kid in your class</h2>
      <p className="mt-1 text-[var(--soft)]">We ask their parent for you.</p>
      <div className="mt-4 grid gap-5 sm:grid-cols-2">
        <label className="font-semibold">
          Student
          <select value={kid} onChange={(e) => setKid(e.target.value)} className={box}>
            {kids.map((k) => (
              <option key={k.id} value={k.id}>
                {k.name}
              </option>
            ))}
          </select>
        </label>
        <label className="font-semibold">
          Subject
          <select value={area} onChange={(e) => setArea(e.target.value as BucketId)} className={box}>
            {BUCKETS.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <button type="submit" className="lula-btn mt-5" disabled={busy}>
        {busy ? "Asking…" : "Ask their parent"}
      </button>
      {note}
    </form>
  );
}

export function Students({ d }: { d: Teaching }) {
  const { busy, run, note } = useRun();
  const asks = d.students.filter((s) => s.status === "asked");
  const mine = d.students.filter((s) => s.status === "active");
  const waiting = d.students.filter((s) => s.status === "invited");
  const next = (kid: string) => d.upcoming.find((s) => s.kids.some((k) => k.id === kid));
  return (
    <div className="space-y-6">
      {asks.map((s) => (
        <section key={s.id} className="rounded-2xl border-2 border-[var(--gold)] p-5 sm:p-7">
          <h2 className="text-2xl font-extrabold">Can you tutor {s.name}?</h2>
          <p className="mt-1 text-lg text-[var(--soft)]">
            {gradeName(s.grade)}, {bucket(s.bucket).name.toLowerCase()}
          </p>
          {s.note && <p className="mt-3 max-w-2xl whitespace-pre-wrap rounded-xl bg-[var(--deep)] p-4 text-lg">{s.note}</p>}
          <div className="mt-4 flex flex-wrap items-center gap-6">
            <button type="button" className="lula-btn" disabled={busy} onClick={() => run(() => answerParent(s.id, true), `You're tutoring ${s.name}. Plan your first session.`)}>
              Yes
            </button>
            <button type="button" className={link} disabled={busy} onClick={() => run(() => answerParent(s.id, false), "OK. We told their parent.")}>
              I can&apos;t right now
            </button>
          </div>
        </section>
      ))}
      {note}
      {mine.length > 0 ? (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {mine.map((s) => (
            <li key={s.id}>
              <Link href={`/lula/studio/students/${s.kid}`} className="block h-full rounded-2xl p-6 text-[var(--ink)] hover:brightness-105" style={{ background: bucket(s.bucket).color }}>
                <span className="lula-shout block text-3xl">{s.name}</span>
                <span className="mt-1 block font-bold">
                  {gradeName(s.grade)}, {bucket(s.bucket).name.toLowerCase()}
                </span>
                <span className="mt-5 block text-lg font-medium leading-snug">{s.goal || "No goal set yet"}</span>
                <span className="mt-3 block font-semibold">{next(s.kid) ? `Next: ${whenText(next(s.kid)!.startsAt)}` : "Nothing planned"}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        !asks.length && <p className="text-lg text-[var(--soft)]">You don&apos;t have students yet. Invite a family below, or let parents find you: they can ask for you from their own page.</p>
      )}
      {waiting.map((s) => (
        <p key={s.id} className="flex flex-wrap items-center gap-x-6 text-lg">
          <span>
            <strong>{s.name}:</strong> waiting for their parent to say yes.
          </span>
          <button type="button" className={link} disabled={busy} onClick={() => run(() => endTutoring(s.id))}>
            Take it back
          </button>
        </p>
      ))}
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Invite />
        {d.inClass.length > 0 && <Offer kids={d.inClass} />}
      </div>
    </div>
  );
}
