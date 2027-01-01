"use client";

// A kid's tutoring, on their parent's page.

import { useState } from "react";
import { useRun } from "@/components/lula/use-run";
import { answerTutor, askForTutor, cantMakeIt, stopTutoring, type FamilyTutoring } from "@/lib/actions/lula-tutoring-family";
import type { FamilyKid } from "@/lib/actions/lula-family";
import { bucket, BUCKETS, type BucketId } from "@/lib/lula/buckets";
import { dayText, hoursText, WENT, whenText } from "@/lib/lula/tutoring-shared";
import { box } from "./fields";

const link = "min-h-11 font-semibold underline underline-offset-4";

function Ask({ kid, data }: { kid: FamilyKid; data: FamilyTutoring }) {
  const { busy, run, note } = useRun();
  const mine = data.kids[kid.id].tutors.map((t) => t.tutor);
  const choices = data.choices.filter((c) => c.schools.includes(kid.school) && !mine.includes(c.id));
  const invite = choices.find((c) => data.invited.includes(c.id));
  const [open, setOpen] = useState(!!invite);
  const [tutor, setTutor] = useState(invite?.id ?? choices[0]?.id ?? "");
  const [area, setArea] = useState<BucketId>("math");
  const [text, setText] = useState("");
  if (!choices.length) return mine.length ? null : <p className="mt-2 text-lg text-[var(--soft)]">No educators are open for {kid.name}&apos;s school yet. We&apos;ll keep adding them.</p>;
  if (!open)
    return (
      <>
        <button type="button" className="lula-btn lula-btn-quiet mt-4" onClick={() => setOpen(true)}>
          {mine.length ? "Ask another tutor" : "Ask for a tutor"}
        </button>
        {note}
      </>
    );
  const picked = choices.find((c) => c.id === tutor);
  return (
    <form method="post"
      className="mt-4 max-w-2xl space-y-5 rounded-xl bg-[var(--deep)] p-5"
      onSubmit={async (e) => {
        e.preventDefault();
        const invited = data.invited.includes(tutor);
        if (await run(() => askForTutor({ kid: kid.id, tutor, bucket: area, note: text }), invited ? `${picked?.name} is ${kid.name}'s tutor now.` : `Asked. We'll email you when ${picked?.name} answers.`)) setOpen(false);
      }}
    >
      {invite && <p className="text-lg font-semibold">{invite.name} invited you. Say yes and they can plan the first session.</p>}
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="font-semibold">
          Tutor
          <select value={tutor} onChange={(e) => setTutor(e.target.value)} className={box}>
            {choices.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.subjects.map((s) => bucket(s).name).join(", ")})
              </option>
            ))}
          </select>
          {picked && (
            <a href={`/lula/educators/${picked.slug}`} target="_blank" rel="noopener" className="mt-1 inline-block py-1 underline underline-offset-4">
              See {picked.name}&apos;s page
            </a>
          )}
        </label>
        <label className="font-semibold">
          Help with
          <select value={area} onChange={(e) => setArea(e.target.value as BucketId)} className={box}>
            {BUCKETS.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="block font-semibold">
        What should they know? (optional)
        <textarea rows={3} maxLength={600} value={text} onChange={(e) => setText(e.target.value)} placeholder="Fractions are hard right now. Best after 4 on weekdays." className={box} />
      </label>
      <p className="text-[var(--soft)]">Tutoring is free. Their tutor can see how {kid.name} is doing on LULA: points, classes and check scores.</p>
      <div className="flex flex-wrap items-center gap-6">
        <button type="submit" className="lula-btn" disabled={busy}>
          {busy ? "Sending…" : data.invited.includes(tutor) ? "Yes, start tutoring" : "Ask them"}
        </button>
        <button type="button" className={link} onClick={() => setOpen(false)}>
          Not now
        </button>
      </div>
      {note}
    </form>
  );
}

export function KidTutors({ kid, data }: { kid: FamilyKid; data: FamilyTutoring }) {
  const { busy, run, note } = useRun();
  const { tutors, ahead, past } = data.kids[kid.id];
  return (
    <div className="mt-8 border-t border-[var(--line)] pt-6">
      <h3 className="text-xl font-extrabold">Tutoring</h3>
      {tutors.map((t) => (
        <div key={t.id} className="mt-3">
          {t.status === "invited" ? (
            <div className="rounded-xl border-2 border-[var(--gold)] p-5">
              <p className="text-lg font-bold">
                {t.name} would like to tutor {kid.name}
              </p>
              <p className="mt-1 text-[var(--soft)]">It&apos;s free. They&apos;ll be able to see how {kid.name} is doing on LULA and plan sessions.</p>
              <div className="mt-4 flex flex-wrap items-center gap-6">
                <button type="button" className="lula-btn" disabled={busy} onClick={() => run(() => answerTutor(t.id, true), `${t.name} is ${kid.name}'s tutor now.`)}>
                  Yes
                </button>
                <button type="button" className={link} disabled={busy} onClick={() => run(() => answerTutor(t.id, false), "OK. We told them.")}>
                  Not right now
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-x-6">
              <p className="text-lg">
                <strong>{t.name}</strong>
                {t.status === "asked" ? ". Waiting for their answer." : t.goal ? `. Working on: ${t.goal}` : ""}
              </p>
              <button
                type="button"
                className={link}
                disabled={busy}
                onClick={() => {
                  if (window.confirm(t.status === "asked" ? `Take back your request to ${t.name}?` : `Stop tutoring with ${t.name}? Planned sessions get canceled.`)) void run(() => stopTutoring(t.id), "Done.");
                }}
              >
                {t.status === "asked" ? "Take it back" : "Stop"}
              </button>
            </div>
          )}
        </div>
      ))}
      {ahead.length > 0 && (
        <ul className="mt-4 space-y-3">
          {ahead.slice(0, 5).map((s) => (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-xl bg-[var(--deep)] p-4">
              <div>
                <p className="text-lg font-bold">{whenText(s.when)}</p>
                <p className="text-[var(--soft)]">
                  {hoursText(s.minutes)} with {s.from}.{" "}
                  {s.place === "video" ? (
                    <a href={s.where} target="_blank" rel="noopener noreferrer" className="font-semibold text-white underline underline-offset-4">
                      Video link
                    </a>
                  ) : (
                    s.where
                  )}
                </p>
              </div>
              <button
                type="button"
                className={link}
                disabled={busy}
                onClick={() => {
                  if (window.confirm(`Cancel ${whenText(s.when)}? We'll tell ${s.from}.`)) void run(() => cantMakeIt(s.id, kid.id), "Canceled. We told them.");
                }}
              >
                We can&apos;t make it
              </button>
            </li>
          ))}
        </ul>
      )}
      {ahead.length > 5 && <p className="mt-2 text-[var(--soft)]">And {ahead.length - 5} more after that.</p>}
      {past.length > 0 && (
        <details className="mt-4">
          <summary className="min-h-11 cursor-pointer py-2 text-lg font-semibold">Past sessions</summary>
          <ul className="divide-y divide-[var(--line)]">
            {past.map((s) => (
              <li key={s.when} className="py-3">
                <p className="leading-relaxed">{s.did}</p>
                <p className="mt-1 text-[var(--soft)]">
                  {dayText(s.when)}, {hoursText(s.minutes)} with {s.from}
                  {s.went ? `. ${WENT[s.went - 1].name}.` : "."}
                </p>
              </li>
            ))}
          </ul>
        </details>
      )}
      <Ask kid={kid} data={data} />
      {note}
    </div>
  );
}
