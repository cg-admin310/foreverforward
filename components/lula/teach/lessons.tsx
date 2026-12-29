"use client";

// The educator's courses: write once, read the other versions, and send it in.

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Markdown } from "@/components/network/markdown";
import { Bar } from "@/components/lula/growth";
import { useRun } from "@/components/lula/use-run";
import { changeStyle, readStyle, sendCourse, type MyCourse, type MyLesson } from "@/lib/actions/lula-courses";
import { schoolInfo } from "@/lib/lula/school";
import { cn } from "@/lib/utils";

const link = "min-h-11 font-semibold underline underline-offset-4";
type Style = MyLesson["styles"][number];

function Version({ lesson, style }: { lesson: MyLesson; style: Style }) {
  const { busy, run, note } = useRun();
  const [body, setBody] = useState<string | null>(null);
  if (style.state === "waiting") return <span className="rounded-lg border border-dashed border-[var(--line)] px-3 py-2 text-[var(--soft)]">{style.name}: not yet</span>;
  if (body === null)
    return (
      <>
        <button
          type="button"
          disabled={busy}
          className={cn("min-h-11 rounded-lg bg-[var(--deep)] px-3 font-semibold hover:brightness-125", style.state === "hidden" && "line-through")}
          onClick={() =>
            run(async () => {
              const r = await readStyle(lesson.id, style.id);
              if (!r) return { success: false, error: "We couldn't open that one." };
              setBody(r.body);
              return { success: true };
            })
          }
        >
          {style.name}
          {style.state === "hidden" && <span className="sr-only"> (hidden from kids)</span>}
        </button>
        {note}
      </>
    );
  return (
    <div className="basis-full rounded-xl bg-white p-5 text-[var(--ink)] sm:p-7">
      <div className="mb-4 flex flex-wrap items-center gap-x-6 border-b border-[#CBD2E3] pb-3">
        <strong className="mr-auto text-lg">
          {lesson.title}, {style.name.toLowerCase()}
        </strong>
        <button type="button" className={link} disabled={busy} onClick={() => run(() => changeStyle(lesson.id, style.id, style.state === "hidden" ? "show" : "hide"))}>
          {style.state === "hidden" ? "Let kids see it" : "Hide it from kids"}
        </button>
        <button
          type="button"
          className={link}
          disabled={busy}
          onClick={async () => {
            if (window.confirm("Throw this version away and have a new one written?") && (await run(() => changeStyle(lesson.id, style.id, "again")))) setBody(null);
          }}
        >
          Write a new one
        </button>
        <button type="button" className={link} onClick={() => setBody(null)}>
          Close
        </button>
      </div>
      <Markdown text={body} />
    </div>
  );
}

function Course({ c }: { c: MyCourse }) {
  const router = useRouter();
  const { busy, run, note } = useRun();
  const [working, setWorking] = useState<string | null>(null);
  const missing = c.lessons.reduce((n, l) => n + l.styles.filter((s) => s.state === "waiting").length, 0);
  const tested = c.before >= 4 && c.before === c.after;
  const edit = `/network/${c.org}/manage/courses/${c.id}`;
  const open = c.open;

  const styles = () =>
    run(async () => {
      setWorking("Starting");
      try {
        const r = await fetch("/api/lula/styles", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ courseId: c.id }) });
        if (!r.ok || !r.body) return { success: false, error: (await r.json().catch(() => null))?.error ?? "That didn't go through." };
        const reader = r.body.pipeThrough(new TextDecoderStream()).getReader();
        let rest = "";
        let last: { wrote?: number; of?: number } = {};
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          const lines = (rest + value).split("\n");
          rest = lines.pop()!;
          for (const l of lines) {
            const e = JSON.parse(l) as { done?: number; of?: number; finished?: boolean; wrote?: number };
            if (e.finished) last = e;
            else if (e.of) setWorking(`${e.done} of ${e.of} written`);
          }
        }
        router.refresh();
        return (last.wrote ?? 0) >= (last.of ?? 1) ? { success: true } : { success: false, error: "Some aren't done. We keep trying in the background, so check back in an hour." };
      } finally {
        setWorking(null);
      }
    }, "All written. Read them before kids do.");
  const checks = () =>
    run(async () => {
      setWorking("Writing the checks");
      try {
        const r = await fetch("/api/lula/course", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ step: "checks", courseId: c.id }) });
        const d = await r.json().catch(() => null);
        return r.ok ? { success: true } : { success: false, error: d?.error ?? "That didn't go through." };
      } finally {
        setWorking(null);
      }
    }, "Written. Open the course and read both.");

  return (
    <li className="rounded-2xl bg-[var(--panel)] p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold">{c.title}</h2>
          <p className="mt-0.5 text-[var(--soft)]">
            {schoolInfo(c.school).name}. {open ? "Open to kids." : c.check?.status === "review" ? "With Forever Forward. We'll email you." : "Draft. Kids can't see it."}
          </p>
        </div>
        <Link href={edit} className="lula-btn lula-btn-quiet [--face:var(--deep)]">
          Edit it
        </Link>
      </div>
      {c.check?.status === "changes" && (
        <p className="mt-4 rounded-xl border-2 border-[var(--gold)] p-4">
          <strong>What to change:</strong> {c.check.note}
        </p>
      )}
      <ol className="mt-5 space-y-3">
        {c.lessons.map((l, i) => (
          <li key={l.id} className="flex flex-wrap items-center gap-2.5">
            <span className="mr-2 basis-full text-lg font-semibold sm:basis-auto">
              {i + 1}. {l.title}
            </span>
            {l.styles.map((s) => (
              <Version key={s.id} lesson={l} style={s} />
            ))}
          </li>
        ))}
      </ol>
      {!c.lessons.length && <p className="mt-4 text-[var(--soft)]">No lessons yet.</p>}
      <p className="mt-5">
        <strong>Before and after checks:</strong> {tested ? `${c.before} questions each` : c.before || c.after ? `${c.before} before, ${c.after} after. They need the same number, 4 or more.` : "not written yet"}
      </p>
      {c.all ? (
        <div className="mt-4 max-w-2xl space-y-4">
          {c.low && <Bar label={`The ${c.low.count} who started lowest`} before={c.low.before} after={c.low.after} />}
          <Bar label="Everyone" before={c.all.before} after={c.all.after} />
        </div>
      ) : (
        open && <p className="mt-2 text-[var(--soft)]">{c.both ? `${c.both} finished both checks. ` : ""}Class scores show once five kids finish. Your own students&apos; scores are on their pages.</p>
      )}
      <div className="mt-5 flex flex-wrap items-center gap-3">
        {!open && c.check?.status !== "review" && tested && c.lessons.length > 0 && (
          <button type="button" className="lula-btn" disabled={busy} onClick={() => run(() => sendCourse(c.id), "Sent. We'll read it and email you.")}>
            Send it in
          </button>
        )}
        {!tested && c.lessons.length > 0 && !c.taken && (
          <button type="button" className="lula-btn" disabled={busy} onClick={() => (!c.before && !c.after) || window.confirm("Replace the questions that are there now?") ? void checks() : undefined}>
            Write the checks for me
          </button>
        )}
        {missing > 0 && (
          <button type="button" className="lula-btn lula-btn-quiet [--face:var(--deep)]" disabled={busy} onClick={styles}>
            Write the {missing} missing version{missing === 1 ? "" : "s"} now
          </button>
        )}
      </div>
      {working && (
        <p className="mt-4 text-lg font-bold" aria-live="polite">
          {working}…
        </p>
      )}
      {note}
    </li>
  );
}

export function Lessons({ courses }: { courses: MyCourse[] }) {
  return courses.length ? (
    <ul className="space-y-6">
      {courses.map((c) => (
        <Course key={c.id} c={c} />
      ))}
    </ul>
  ) : (
    <p className="text-lg text-[var(--soft)]">Nothing here yet. Paste in a lesson you already teach, and we&apos;ll do the rest.</p>
  );
}
