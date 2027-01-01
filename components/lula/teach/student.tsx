"use client";

// One student: the goal, how they're doing, and what to work on next.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useRun } from "@/components/lula/use-run";
import { box } from "@/components/lula/family/fields";
import { writeHome } from "@/lib/actions/lula-notes";
import { endTutoring, giveCourse, saveGoal, type StudentPage } from "@/lib/actions/lula-tutoring";
import { BUCKETS, type BucketId } from "@/lib/lula/buckets";
import { MOOD_LINE } from "@/lib/lula/planet";
import { gradeName } from "@/lib/lula/school";
import { dayText, hoursText, THANKS, WENT, whenText, type Place } from "@/lib/lula/tutoring-shared";
import { TrackReport } from "@/components/lula/tracks/report";
import { LearningReport } from "@/components/lula/learning-report";
import { CourseRecord, GameRecord, SkillRecord } from "@/components/lula/track-record";
import { SessionForm, type Mode } from "./session-form";

const card = "rounded-2xl bg-[var(--panel)] p-5 sm:p-7";

function Goal({ s }: { s: StudentPage["student"] }) {
  const { busy, run, note } = useRun();
  const [goal, setGoal] = useState(s.goal);
  const [area, setArea] = useState<BucketId>(s.bucket);
  return (
    <form method="post"
      className={card}
      onSubmit={(e) => {
        e.preventDefault();
        void run(() => saveGoal(s.id, goal, area), "Saved.");
      }}
    >
      <h2 className="text-2xl font-extrabold">What you&apos;re working toward</h2>
      <div className="mt-4 grid gap-5 sm:grid-cols-[1fr_11rem]">
        <label className="font-semibold">
          Goal. Their parent sees this.
          <input value={goal} maxLength={300} onChange={(e) => setGoal(e.target.value)} placeholder="Add fractions with different bottoms, without help" className={box} />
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
        Save
      </button>
      {note}
    </form>
  );
}

function Home({ kid, name }: { kid: string; name: string }) {
  const { busy, run, note } = useRun();
  const [body, setBody] = useState("");
  return (
    <form method="post"
      className={card}
      onSubmit={async (e) => {
        e.preventDefault();
        if (await run(() => writeHome({ kid, body }), "Sent.")) setBody("");
      }}
    >
      <h2 className="text-2xl font-extrabold">Write home</h2>
      <label className="mt-2 block font-semibold">
        {`A note to ${name}'s parent. ${name} doesn't see it.`}
        <textarea required minLength={10} maxLength={1000} rows={4} value={body} onChange={(e) => setBody(e.target.value)} className={box} />
      </label>
      <button type="submit" className="lula-btn mt-5" disabled={busy}>
        {busy ? "Sending…" : "Send it"}
      </button>
      {note}
    </form>
  );
}

function Give({ kid, courses }: { kid: string; courses: StudentPage["courses"] }) {
  const { busy, run, note } = useRun();
  const [picked, setPicked] = useState("");
  const course = picked || courses[0]?.id || "";
  if (!courses.length) return note;
  return (
    <form method="post"
      className="mt-5"
      onSubmit={(e) => {
        e.preventDefault();
        void run(() => giveCourse(kid, course), "Added. It's in their classes now.").then(() => setPicked(""));
      }}
    >
      <label className="block font-semibold">
        Give them a course
        <select value={course} onChange={(e) => setPicked(e.target.value)} className={box}>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>
      </label>
      <button type="submit" className="lula-btn lula-btn-quiet mt-4 [--face:var(--deep)]" disabled={busy}>
        Add it
      </button>
      {note}
    </form>
  );
}

export function StudentView({ page, places }: { page: StudentPage; places: Place[] }) {
  const router = useRouter();
  const end = useRun();
  const { student: s, progress: p, sessions } = page;
  const [form, setForm] = useState<Mode | null>(null);
  const [said, setSaid] = useState<string | null>(null);
  const most = Math.max(1, ...p.points.map((x) => x.n));
  const done = sessions.filter((x) => x.status === "done" && x.kids[0]?.came);
  const minutes = done.reduce((n, x) => n + x.minutes, 0);
  const missed = p.classes.flatMap((c) => c.missed.map((m) => ({ ...m, from: c.title })));
  const next = sessions.filter((x) => x.status === "planned").at(-1);
  return (
    <>
      <p>
        <Link href="/lula/studio/students" className="font-semibold underline underline-offset-4">
          All students
        </Link>
      </p>
      <div className="mb-8 mt-3 flex flex-wrap items-end justify-between gap-5">
        <div>
          <h1 className="lula-shout text-5xl sm:text-6xl">{s.name}</h1>
          <p className="mt-3 text-lg text-[var(--soft)]">
            {gradeName(s.grade)}. {done.length ? `${done.length} session${done.length === 1 ? "" : "s"}, ${hoursText(minutes)} together.` : "You haven't met yet."} {next && `Next: ${whenText(next.startsAt)}.`}
          </p>
        </div>
        {places.length > 0 && !form && (
          <button type="button" className="lula-btn" onClick={() => (setSaid(null), setForm("plan"))}>
            Plan a session
          </button>
        )}
      </div>
      <div className="space-y-6">
        {said && (
          <p role="status" className="text-lg font-semibold text-[#45F0A0]">
            {said}
          </p>
        )}
        {form && <SessionForm mode={form} kid={s.kid} data={{ students: [s], places }} onClose={(t) => (setForm(null), setSaid(t ?? null))} />}
        <Goal s={s} />
        {Object.keys(p.record.tracks).length > 0 && (
          <section className={card}>
            <h2 className="mb-4 text-2xl font-extrabold">Daily tracks</h2>
            <TrackReport tracks={p.record.tracks} name={s.name} />
          </section>
        )}
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <section className={card}>
            <h2 className="mb-4 text-2xl font-extrabold">Courses</h2>
            <CourseRecord courses={p.record.courses} empty={`Every course has a check before and after. Give ${s.name} one, and how far they came shows here.`} />
            <Give kid={s.kid} courses={page.courses} />
          </section>
          <section className={card}>
            <h2 className="mb-1 text-2xl font-extrabold">Learning games</h2>
            <GameRecord games={p.record.games} empty={`When ${s.name} finishes a learning game, it shows here with what it practices.`} />
            {s.school !== "elementary" && <p className="mt-3 text-[var(--soft)]">Fix-it jobs done: {p.record.jobs} of 10</p>}
          </section>
          <LearningReport record={p.record} />
        {p.record.skills.length > 0 && (
            <section className={card}>
              <SkillRecord skills={p.record.skills} />
            </section>
          )}
          <section className={card}>
            <h2 className="text-2xl font-extrabold">Still tricky</h2>
            {missed.length ? (
              <ul className="mt-3 divide-y divide-[var(--line)]">
                {missed.slice(0, 8).map((m, i) => (
                  <li key={i} className="py-3 leading-snug">
                    <p className="text-lg">{m.ask}</p>
                    <p className="mt-1 text-[var(--soft)]">
                      Answer: {m.right}. From {m.from}.
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-lg text-[var(--soft)]">Questions they miss on a check show up here, so you know where to start.</p>
            )}
          </section>
          <section className={card}>
            <h2 className="text-2xl font-extrabold">Points</h2>
            <p className="mt-1 text-[var(--soft)]">{MOOD_LINE[p.record.planet]}</p>
            <dl className="mt-4 space-y-2.5">
              {p.points.map((x) => (
                <div key={x.id} className="grid grid-cols-[5rem_1fr_3rem] items-center gap-3">
                  <dt className="font-semibold">{x.name}</dt>
                  <dd aria-hidden className="h-3 overflow-hidden rounded-full bg-[var(--deep)]">
                    <span className="block h-full rounded-full" style={{ width: `${(100 * x.n) / most}%`, background: x.color }} />
                  </dd>
                  <dd className="text-right font-bold tabular-nums">{x.n}</dd>
                </div>
              ))}
            </dl>
            {p.recent.length > 0 && (
              <>
                <h3 className="mt-6 text-lg font-extrabold">Lately</h3>
                <ul className="mt-1 divide-y divide-[var(--line)]">
                  {p.recent.slice(0, 5).map((r, i) => (
                    <li key={i} className="flex justify-between gap-4 py-2 leading-snug">
                      <span>{r.line}</span>
                      <span className="shrink-0 text-[var(--soft)]">{dayText(r.at)}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
          <Home kid={s.kid} name={s.name} />
        </div>
        {done.length > 0 && (
          <section className={card}>
            <h2 className="text-2xl font-extrabold">Your sessions</h2>
            <ul className="mt-3 divide-y divide-[var(--line)]">
              {done.map((x) => {
                const k = x.kids[0];
                return (
                  <li key={x.id} className="py-4">
                    <p className="font-bold">
                      {dayText(x.startsAt)}, {hoursText(x.minutes)}
                      {k.went && `. ${WENT[k.went - 1].name}`}
                    </p>
                    <p className="mt-1 max-w-3xl leading-relaxed">{k.did}</p>
                    {k.thanks !== null && (
                      <p className="mt-1 text-[var(--gold)]">
                        {s.name} said: {THANKS[k.thanks]}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        )}
        <button
          type="button"
          className="min-h-11 font-semibold underline underline-offset-4"
          disabled={end.busy}
          onClick={async () => {
            if (window.confirm(`Stop tutoring ${s.name}? Planned sessions get canceled, and we'll find them somebody new.`) && (await end.run(() => endTutoring(s.id)))) router.push("/lula/studio/students");
          }}
        >
          Stop tutoring {s.name}
        </button>
        {end.note}
      </div>
    </>
  );
}
