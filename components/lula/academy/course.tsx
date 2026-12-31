"use client";

// One course: check, lessons, check, and how far you came.

import Link from "next/link";
import { UpNext } from "@/components/lula/paths";
import { useEffect, useRef, useState } from "react";
import { Check as Tick, Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import { academyCourse, COURSE_POINTS, LESSON_POINTS, WAYS, type AcademyLesson, type Ask, type Way } from "@/lib/lula/academy";
import { MAKER_COURSE, PASS, passedMaker } from "@/lib/lula/base";
import { bucket, type BucketId } from "@/lib/lula/buckets";
import { award, doneOnce, saveCheck, useLula } from "@/lib/lula/progress";
import { sfx } from "@/lib/lula/sound";
import { Check } from "./check";
import { Lab } from "./labs";

function Asked({ ask, onDone }: { ask: Ask[]; onDone: () => void }) {
  const [at, setAt] = useState(0);
  const [said, setSaid] = useState<number | null>(null);
  const q = ask[at];
  const right = said === q.right;
  return (
    <div>
      <h3 className="text-2xl font-extrabold leading-snug">{q.q}</h3>
      <div className="mt-4 grid gap-3">
        {q.options.map((o, k) => (
          <button key={o} type="button" disabled={right} onClick={() => (setSaid(k), (k === q.right ? sfx.right : sfx.wrong)())} className={cn("min-h-14 rounded-xl bg-white px-5 py-3 text-left text-lg font-semibold text-[var(--ink)]", said === k && (right ? "bg-[#8DEBC5]" : "bg-[#FFB3A1]"))}>
            {o}
          </button>
        ))}
      </div>
      <p className="mt-4 min-h-7 text-lg" aria-live="polite">
        {said === null ? "" : right ? q.why : "Not quite. Look again."}
      </p>
      {right && (
        <button type="button" className="lula-btn mt-3" onClick={() => (at + 1 < ask.length ? (setAt(at + 1), setSaid(null)) : onDone())}>
          {at + 1 < ask.length ? "Next" : "Finish the lesson"}
        </button>
      )}
    </div>
  );
}

function Lesson({ lesson, bucketId, course, onDone }: { lesson: AcademyLesson; bucketId: BucketId; course: string; onDone: () => void }) {
  const [way, setWay] = useState<Way>("plain");
  const [part, setPart] = useState<"read" | "lab" | "ask">("read");
  const [labDone, setLabDone] = useState(false);
  const text = lesson.ways[way];
  return (
    <article>
      <h2 className="lula-shout text-4xl sm:text-5xl">{lesson.title}</h2>
      {part === "read" && (
        <>
          <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="How do you want it?">
            {WAYS.map((w) => (
              <button key={w.id} type="button" aria-pressed={way === w.id} onClick={() => setWay(w.id)} className={cn("min-h-14 rounded-xl bg-[var(--panel)] px-4 py-2 text-left", way === w.id && "bg-[var(--gold)] text-[var(--ink)]")}>
                <span className="block font-extrabold">{w.name}</span>
                <span className="block text-sm">{w.line}</span>
              </button>
            ))}
          </div>
          {way === "steps" ? (
            <ol className="mt-7 max-w-2xl space-y-4">
              {text.map((t, i) => (
                <li key={t} className="flex gap-4 text-xl leading-relaxed">
                  <span className="lula-shout flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xl text-[var(--ink)]" style={{ background: bucket(bucketId).color }}>
                    {i + 1}
                  </span>
                  {t}
                </li>
              ))}
            </ol>
          ) : (
            <div className="mt-7 max-w-2xl space-y-5 text-xl leading-relaxed">
              {text.map((t) => (
                <p key={t}>{t}</p>
              ))}
            </div>
          )}
          <button type="button" className="lula-btn mt-8" onClick={() => setPart(lesson.lab ? "lab" : "ask")}>
            {lesson.lab ? "Try it" : "Got it"}
          </button>
        </>
      )}
      {part === "lab" && lesson.lab && (
        <div className="mt-6">
          <Lab lab={lesson.lab} onDone={() => setLabDone(true)} />
          {labDone && (
            <button type="button" className="lula-btn mt-6" onClick={() => setPart("ask")}>
              Next
            </button>
          )}
        </div>
      )}
      {part === "ask" && (
        <div className="mt-6">
          <Asked
            ask={lesson.ask}
            onDone={() => {
              award(bucketId, doneOnce(`l:${course}:${lesson.id}`) ? LESSON_POINTS : 0, { title: lesson.title, skill: "Lesson" });
              sfx.win();
              onDone();
            }}
          />
        </div>
      )}
    </article>
  );
}

export function Course({ id }: { id: string }) {
  const top = useRef<HTMLDivElement>(null);
  const c = academyCourse(id)!;
  const save = useLula();
  const [open, setOpen] = useState<string | null>(null);
  const [before, after] = save.checks[c.id] ?? [-1, -1];
  const did = (l: AcademyLesson) => save.done.includes(`l:${c.id}:${l.id}`);
  const all = c.lessons.every(did);
  const finished = save.done.includes(`course:${c.id}`);
  const lesson = c.lessons.find((l) => l.id === open);
  const upNext = c.lessons.find((l) => !did(l));
  const started = useRef(false);
  useEffect(() => {
    // Each screen starts at its top, for eyes and for screen readers.
    if (started.current) (scrollTo({ top: 0 }), top.current?.focus({ preventScroll: true }));
    started.current = true;
  }, [open]);
  const back = (
    <div ref={top} tabIndex={-1} className="outline-none">
      <button type="button" className="mb-6 min-h-11 font-semibold text-[var(--soft)] underline underline-offset-4" onClick={() => setOpen(null)}>
        Back to {c.name}
      </button>
    </div>
  );
  if (open === "before" || (before < 0 && open))
    return (
      <>
        {back}
        <Check key="before" pool={c.before} title="Quick check first" line="Six questions to see where you're starting. Nobody's grading you. If you don't know one, say so." onDone={(s) => (saveCheck(c.id, 0, s), setOpen(null))} />
      </>
    );
  if (open === "after")
    return (
      <>
        {back}
        <Check
          key="after"
          pool={c.after}
          title="Show what you know"
          line="Six new questions. They get harder when you're right."
          onDone={(s) => {
            saveCheck(c.id, 1, s);
            if (doneOnce(`course:${c.id}`)) award(c.bucket, COURSE_POINTS, { title: c.name, skill: "Course" });
            sfx.win();
            setOpen(null);
          }}
        />
      </>
    );
  if (lesson)
    return (
      <>
        {back}
        <Lesson key={lesson.id} lesson={lesson} bucketId={c.bucket} course={c.id} onDone={() => setOpen(null)} />
      </>
    );
  const row = (key: string, name: string, line: string, done: boolean, shut: boolean) => (
    <li key={key}>
      <button type="button" disabled={shut} onClick={() => setOpen(key)} className="flex min-h-20 w-full items-center gap-4 rounded-2xl bg-white px-5 py-4 text-left text-[var(--ink)] hover:bg-[#E4EAFB] disabled:bg-[var(--panel)] disabled:text-[var(--soft)]">
        <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-full", done ? "bg-[#0C7A5F] text-white" : "border-2 border-current")}>{done ? <Tick className="h-6 w-6" aria-label="Done" /> : shut ? <Lock className="h-5 w-5" aria-label="Locked" /> : null}</span>
        <span>
          <span className="block text-xl font-extrabold leading-tight">{name}</span>
          <span className="block font-medium">{line}</span>
        </span>
      </button>
    </li>
  );
  return (
    <div ref={top} tabIndex={-1} className="outline-none">
      <h1 className="lula-shout text-5xl text-[var(--gold)] sm:text-7xl">
        {c.name}
      </h1>
      <p className="mt-4 max-w-xl text-xl leading-relaxed">{c.line}</p>
      {finished && (
        <div className="mt-8 rounded-2xl bg-[var(--gold)] p-6 text-[var(--ink)]">
          <p className="lula-shout text-3xl">You finished it</p>
          <p className="mt-2 text-lg font-semibold">
            You started at {before} out of 100. Now you&apos;re at {after}.{after > before ? ` That's up ${after - before}.` : after < before ? " Some days are like that. Try the last check again any time." : ""}
          </p>
          {c.id === MAKER_COURSE && !passedMaker(save) && <p className="mt-3 text-lg font-semibold">Score {PASS} or better on the last check and you can send your own game to the arcade. Look back at any lesson, then try it again.</p>}
          {c.id === MAKER_COURSE && passedMaker(save) && (
            <Link href="/lula/arcade?tab=lab" className="mt-4 inline-flex min-h-12 items-center rounded-xl bg-[var(--ink)] px-5 font-bold text-white">
              Send in your game
            </Link>
          )}
          <UpNext kind="course" id={c.id} tone="gold" />
          {c.id !== MAKER_COURSE && (
            <Link href="/lula/courses" className="mt-4 inline-flex min-h-12 items-center font-bold underline underline-offset-4">
              See all the paths
            </Link>
          )}
        </div>
      )}
      {!finished && (
        <button type="button" className="lula-btn mt-7 !min-h-14 text-lg" onClick={() => setOpen(before < 0 ? "before" : (upNext?.id ?? "after"))}>
          {before < 0 ? "Start here" : upNext ? `Next: ${upNext.title}` : "Show what you know"}
        </button>
      )}
      <ol className="mt-8 space-y-3">
        {row("before", "Quick check", before >= 0 ? `You started at ${before} out of 100` : "Six questions. See where you're starting", before >= 0, before >= 0)}
        {c.lessons.map((l) => row(l.id, l.title, `${l.minutes} min, +${LESSON_POINTS}`, did(l), before < 0))}
        {row("after", "Show what you know", all ? `Six new questions, +${COURSE_POINTS}` : "Finish the lessons first", after >= 0, !all)}
      </ol>
      <p className="mt-6 text-[var(--soft)]">
        The whole course is worth {c.lessons.length * LESSON_POINTS + COURSE_POINTS} points.{c.opens && ` It also opens: ${c.opens.toLowerCase()}.`}
      </p>
      <details className="mt-8 max-w-2xl rounded-2xl border-2 border-[var(--line)] p-5">
        <summary className="cursor-pointer text-lg font-bold">Standards, for grown-ups</summary>
        <p className="mt-3 text-[var(--soft)]">We aligned this course to these. The organizations behind them haven&apos;t reviewed it.</p>
        <ul className="mt-3 space-y-2">
          {c.standards.map((s) => (
            <li key={s.code}>
              <strong>{s.code}</strong>: {s.says}
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}
