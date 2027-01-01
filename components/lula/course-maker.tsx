"use client";

// An educator describes a course, edits the plan, and gets a draft.

import Link from "next/link";
import { useState } from "react";
import { COURSE_GRADES, orgOf, schoolOfCourse, type School } from "@/lib/lula/school";
import type { Brief, Plan } from "@/lib/lula/course-maker";

const box = "mt-1.5 min-h-12 w-full rounded-xl bg-white px-4 py-2.5 font-normal text-[var(--ink)]";
const OFFLINE = "That didn't go through. Check your connection and try again.";

export function CourseMaker({ voice, into, subjects, teaches }: { voice: string; into: string; subjects: string[]; teaches: School[] }) {
  const [brief, setBrief] = useState<Brief>({ title: "", grade: COURSE_GRADES.find((g) => teaches.includes(schoolOfCourse(g))) ?? "6th", subject: subjects[0] ?? "Math", standard: "", goal: "", notes: "", voice, into, lessons: 4, keep: false });
  const [plan, setPlan] = useState<Plan | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [courseId, setCourseId] = useState<string | null>(null);
  const set = (p: Partial<Brief>) => setBrief({ ...brief, ...p });
  const post = (body: object) => fetch("/api/lula/course", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const fail = (text: string) => (setBusy(null), setError(text));

  async function makePlan() {
    setError(null);
    setBusy("Planning it out");
    try {
      const r = await post({ step: "plan", brief });
      const d = await r.json();
      if (!r.ok) return fail(d.error ?? OFFLINE);
      setPlan(d.plan);
      setBusy(null);
    } catch {
      fail(OFFLINE);
    }
  }
  async function write() {
    setError(null);
    setBusy("Getting started");
    try {
      const r = await post({ step: "write", brief, plan });
      if (!r.ok || !r.body) return fail((await r.json().catch(() => null))?.error ?? OFFLINE);
      const reader = r.body.pipeThrough(new TextDecoderStream()).getReader();
      let rest = "";
      let id: string | null = null;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        const lines = (rest + value).split("\n");
        rest = lines.pop()!;
        for (const l of lines) {
          const e = JSON.parse(l) as { say?: string; error?: string; courseId?: string };
          if (e.error) return fail(e.error);
          if (e.say) setBusy(e.say);
          if (e.courseId) id = e.courseId;
        }
      }
      if (!id) return fail(OFFLINE);
      setBusy(null);
      setCourseId(id);
    } catch {
      fail(OFFLINE);
    }
  }

  const status = (
    <div className="mt-6 min-h-8" aria-live="polite">
      {busy && <p className="text-lg font-bold">{busy}…</p>}
      {error && (
        <p role="alert" className="text-lg font-semibold text-[#FFB3A1]">
          {error}
        </p>
      )}
    </div>
  );

  if (courseId)
    return (
      <div className="max-w-2xl">
        <h2 className="lula-shout text-4xl">Your draft is ready</h2>
        <p className="mt-4 text-xl leading-relaxed">Read every lesson before you publish. Check the facts, work the examples, and change anything that doesn&apos;t sound like you. Kids can&apos;t see it until you open it up.</p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link href={`/network/${orgOf(schoolOfCourse(brief.grade))}/manage/courses/${courseId}`} className="lula-btn text-lg">
            Read and edit it
          </Link>
          <Link href="/lula/studio/lessons" className="lula-btn lula-btn-quiet">
            Go to your lessons
          </Link>
        </div>
        <p className="mt-6 text-[var(--soft)]">You only make it once. In about an hour, each lesson gets a story, a picture and a step-by-step version too. If you edit a lesson, those get written again. When it&apos;s ready, send it to us from your lessons page and we&apos;ll open it to kids.</p>
      </div>
    );

  if (plan) {
    const lesson = (i: number, p: Partial<Plan["lessons"][number]>) => setPlan({ ...plan, lessons: plan.lessons.map((l, k) => (k === i ? { ...l, ...p } : l)) });
    const move = (i: number) => {
      const l = [...plan.lessons];
      [l[i - 1], l[i]] = [l[i], l[i - 1]];
      setPlan({ ...plan, lessons: l });
    };
    return (
      <div className="max-w-3xl">
        <h2 className="lula-shout text-4xl">Here&apos;s the plan</h2>
        <p className="mt-3 text-lg text-[var(--soft)]">Change anything. The lessons get written from what&apos;s here.</p>
        <fieldset disabled={!!busy} className="mt-7 space-y-5">
          <label className="block font-semibold">
            What kids read first
            <textarea rows={2} maxLength={400} value={plan.summary} onChange={(e) => setPlan({ ...plan, summary: e.target.value })} className={box} />
          </label>
          {plan.lessons.map((l, i) => (
            <div key={i} className="space-y-4 rounded-2xl bg-[var(--panel)] p-5">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-xl font-extrabold">Lesson {i + 1}</h3>
                <span className="flex gap-4 font-semibold">
                  {i > 0 && (
                    <button type="button" className="min-h-11 underline underline-offset-4" onClick={() => move(i)}>
                      Move up
                    </button>
                  )}
                  {plan.lessons.length > 1 && (
                    <button type="button" className="min-h-11 underline underline-offset-4" onClick={() => setPlan({ ...plan, lessons: plan.lessons.filter((_, k) => k !== i) })}>
                      Remove
                    </button>
                  )}
                </span>
              </div>
              <label className="block font-semibold">
                Title
                <input value={l.title} maxLength={120} onChange={(e) => lesson(i, { title: e.target.value })} className={box} />
              </label>
              <label className="block font-semibold">
                What it teaches
                <textarea rows={2} maxLength={500} value={l.teaches} onChange={(e) => lesson(i, { teaches: e.target.value })} className={box} />
              </label>
              <label className="block font-semibold">
                What they do
                <textarea rows={2} maxLength={500} value={l.activity} onChange={(e) => lesson(i, { activity: e.target.value })} className={box} />
              </label>
            </div>
          ))}
          <div className="flex flex-wrap gap-3">
            <button type="button" className="lula-btn text-lg" onClick={write}>
              Write the lessons
            </button>
            <button type="button" className="lula-btn lula-btn-quiet" onClick={() => setPlan(null)}>
              Back
            </button>
          </div>
        </fieldset>
        <p className="mt-4 text-[var(--soft)]">This takes a few minutes. Keep the page open.</p>
        {status}
      </div>
    );
  }

  return (
    <form method="post"
      className="max-w-3xl"
      onSubmit={(e) => {
        e.preventDefault();
        void makePlan();
      }}
    >
      <fieldset disabled={!!busy} className="space-y-5">
        <label className="block font-semibold">
          Name of the course
          <input required minLength={3} maxLength={100} value={brief.title} onChange={(e) => set({ title: e.target.value })} className={box} />
        </label>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="block font-semibold">
            Grade
            <select value={brief.grade} onChange={(e) => set({ grade: e.target.value as Brief["grade"] })} className={box}>
              {COURSE_GRADES.filter((g) => teaches.includes(schoolOfCourse(g))).map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
          </label>
          <label className="block font-semibold">
            Subject
            <input required minLength={2} maxLength={60} value={brief.subject} onChange={(e) => set({ subject: e.target.value })} className={box} />
          </label>
          <label className="block font-semibold">
            How many lessons
            <select value={brief.lessons} onChange={(e) => set({ lessons: Number(e.target.value) })} className={box}>
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
        </div>
        <label className="block font-semibold">
          Standard it lines up with (optional)
          <input maxLength={200} value={brief.standard} onChange={(e) => set({ standard: e.target.value })} placeholder="6.RP.A.3, unit rates" className={box} />
        </label>
        <label className="block font-semibold">
          By the end, kids can…
          <textarea required minLength={10} maxLength={600} rows={2} value={brief.goal} onChange={(e) => set({ goal: e.target.value })} className={box} />
        </label>
        <label className="block font-semibold">
          Your lesson plan or notes (optional)
          <textarea maxLength={12000} rows={8} value={brief.notes} onChange={(e) => set({ notes: e.target.value })} placeholder="Paste a whole lesson plan, or jot down what you'd say. Leave out kids' names." className={box} />
        </label>
        {brief.notes.trim().length > 40 && (
          <label className="flex items-start gap-3 leading-snug">
            <input type="checkbox" checked={brief.keep} onChange={(e) => set({ keep: e.target.checked })} className="mt-0.5 h-6 w-6 shrink-0 accent-[#FFC93C]" />
            <span>This is my finished lesson. Keep it close to how I wrote it.</span>
          </label>
        )}
        <label className="block font-semibold">
          How you sound when you teach
          <textarea maxLength={600} rows={3} value={brief.voice} onChange={(e) => set({ voice: e.target.value })} className={box} />
        </label>
        <label className="block font-semibold">
          Use examples from
          <input maxLength={200} value={brief.into} onChange={(e) => set({ into: e.target.value })} placeholder="basketball, cooking, sci-fi" className={box} />
        </label>
        <button type="submit" className="lula-btn text-lg">
          Plan it with me
        </button>
      </fieldset>
      {status}
    </form>
  );
}
